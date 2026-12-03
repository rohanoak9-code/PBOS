// src/screens/HomeScreen.tsx
// PBOS V1 — HOME SCREEN (BTS 2 — Containers/Home layout merge)
//
// Architecture (locked decision, BTS 2):
//   - Containers is the persistent BASE LAYER, always rendered underneath.
//   - The task deck (header, cards, FAB) is an OVERLAY stacked on top,
//     like a physical card sitting on a table.
//   - Swipe UP on the deck, or tap the "Containers" toggle button, slides
//     the deck away to reveal Containers underneath. Swipe DOWN (or tap
//     the toggle again) brings the deck back.
//   - When every card is swiped/completed, there's nothing left to slide
//     away — Containers is simply visible. No special-case transition.
//   - Tapping a container opens ContainerScreen as a modal, directly from
//     Home — no tab switch (the Containers tab was removed entirely).
//   - Animation uses React Native's built-in Animated + PanResponder —
//     deliberately no gesture-handler/reanimated dependency added, given
//     this project's history of native-dependency breakage on Hermes/Android.
//   - Card swipe (left = Skip, right = Complete) uses a second PanResponder
//     scoped to just the current card, independent of the deck-reveal one.

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator, Animated, Dimensions, PanResponder, Pressable,
  SafeAreaView, ScrollView, StyleSheet, Text, View,
} from 'react-native';
import type { HomeStackScreenProps } from '@navigation/types';
import { RADIUS, SPACING, TYPE, getCardElevation } from '@theme/tokens';
import type { ColorTokens, ThemeName } from '@theme/tokens';
import { useThemeColors, useThemeStore } from '@stores/themeStore';
import { useTaskStore } from '@stores/taskStore';
import { useContainerStore } from '@stores/containerStore';
import * as goalRepository from '@repositories/goalRepository';
import type { Goal } from '@db/types';
import { CreateTaskModal } from '../components/CreateTaskModal';
import { GoalCompletionPrompt } from '../components/GoalCompletionPrompt';
import { ContainersBaseLayer } from '../components/ContainersBaseLayer';
import ContainerScreen from './ContainerScreen';

const V1_USER_ID = 'user_001';
const SWIPE_THRESHOLD = 80; // px of vertical drag before a swipe commits
const SLIDE_DURATION = 260; // ms
const CARD_SWIPE_THRESHOLD = 100; // px of horizontal drag before a card swipe commits

interface DeckCardDisplay {
  taskId: string; containerId: string; title: string;
  containerName: string; goalTitle: string | null;
  goalProgress: number | null; contextSentence: string | null;
  flashNote: string | null; skipCount: number;
}

interface SessionAction {
  taskId: string; title: string; containerName: string;
  action: 'completed' | 'skipped' | 'moved';
}

interface GoalInfo { title: string; progress: number }

export const HomeScreen: React.FC<HomeStackScreenProps<'HomeScreen'>> = ({ navigation }) => {
  const colors = useThemeColors();
  const theme = useThemeStore((s) => s.theme);
  const styles = useMemo(() => createStyles(colors, theme), [colors, theme]);

  const tasks = useTaskStore((s) => s.tasks);
  const tasksLoading = useTaskStore((s) => s.loading);
  const loadDeckForUser = useTaskStore((s) => s.loadDeckForUser);
  const loadAllTasksForUser = useTaskStore((s) => s.loadAllTasksForUser);
  const completeTask = useTaskStore((s) => s.completeTask);
  const skipTask = useTaskStore((s) => s.skipTask);
  const moveTask = useTaskStore((s) => s.moveTask);
  const containers = useContainerStore((s) => s.containers);
  const loadContainers = useContainerStore((s) => s.loadContainers);

  const [deckIndex, setDeckIndex] = useState(0);
  const [actionInProgress, setActionInProgress] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [sessionHistory, setSessionHistory] = useState<SessionAction[]>([]);
  const [selectedContainerId, setSelectedContainerId] = useState<string | null>(null);

  // taskId -> primary linked goal info (title + computed % complete)
  const [goalInfoByTask, setGoalInfoByTask] = useState<Record<string, GoalInfo | null>>({});

  // Goals detected as "just became fully complete" after a task completion.
  // Processed one at a time; deck only advances once this queue is empty.
  const [completionQueue, setCompletionQueue] = useState<Goal[]>([]);

  // ── Deck-reveal animation ────────────────────────────────────────────────
  const screenHeight = Dimensions.get('window').height;
  const translateY = useRef(new Animated.Value(0)).current;
  const [containersVisible, setContainersVisible] = useState(false);
  const containersVisibleRef = useRef(false);
  useEffect(() => { containersVisibleRef.current = containersVisible; }, [containersVisible]);

  const revealContainers = () => {
    Animated.timing(translateY, { toValue: -screenHeight, duration: SLIDE_DURATION, useNativeDriver: true }).start();
    setContainersVisible(true);
  };
  const hideContainers = () => {
    Animated.timing(translateY, { toValue: 0, duration: SLIDE_DURATION, useNativeDriver: true }).start();
    setContainersVisible(false);
  };
  const toggleContainers = () => (containersVisibleRef.current ? hideContainers() : revealContainers());

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gesture) => Math.abs(gesture.dy) > 12 && Math.abs(gesture.dy) > Math.abs(gesture.dx),
      onPanResponderMove: (_, gesture) => {
        if (!containersVisibleRef.current) {
          // Deck at rest — only allow dragging upward to peek at containers.
          if (gesture.dy < 0) translateY.setValue(gesture.dy);
        } else {
          // Containers revealed — only allow dragging downward to bring deck back.
          const next = -screenHeight + gesture.dy;
          if (next <= 0) translateY.setValue(next);
        }
      },
      onPanResponderRelease: (_, gesture) => {
        if (!containersVisibleRef.current) {
          if (gesture.dy < -SWIPE_THRESHOLD) revealContainers(); else hideContainers();
        } else {
          if (gesture.dy > SWIPE_THRESHOLD) hideContainers(); else revealContainers();
        }
      },
    })
  ).current;

  // ── Card swipe animation (left = Skip, right = Complete) ────────────────
  const cardTranslateX = useRef(new Animated.Value(0)).current;

  const cardPanResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gesture) => Math.abs(gesture.dx) > 12 && Math.abs(gesture.dx) > Math.abs(gesture.dy),
      onPanResponderMove: (_, gesture) => { cardTranslateX.setValue(gesture.dx); },
      onPanResponderRelease: (_, gesture) => {
        if (gesture.dx > CARD_SWIPE_THRESHOLD) {
          Animated.timing(cardTranslateX, { toValue: 500, duration: 200, useNativeDriver: true })
            .start(() => { cardTranslateX.setValue(0); handleComplete(); });
        } else if (gesture.dx < -CARD_SWIPE_THRESHOLD) {
          Animated.timing(cardTranslateX, { toValue: -500, duration: 200, useNativeDriver: true })
            .start(() => { cardTranslateX.setValue(0); handleSkip(); });
        } else {
          Animated.spring(cardTranslateX, { toValue: 0, useNativeDriver: true }).start();
        }
      },
    })
  ).current;

  useEffect(() => {
    translateY.setValue(0);
    setContainersVisible(false);
    loadDeckForUser(V1_USER_ID);
    loadAllTasksForUser(V1_USER_ID);
    loadContainers(V1_USER_ID);
  }, []);

  // Reload goal context whenever the task list changes (new task, completion, etc.)
  useEffect(() => {
    let cancelled = false;

    async function loadGoalInfo() {
      if (tasks.length === 0) return;
      const entries = await Promise.all(
        tasks.map(async (task) => {
          try {
            const linkedGoals = await goalRepository.getGoalsForTask(task.id);
            if (linkedGoals.length === 0) return [task.id, null] as const;

            const primary = linkedGoals[0]; // first linked goal — see DESIGN NOTE above
            const { completed, total } = await goalRepository.calculateGoalProgress(primary.id);
            const progress = total > 0 ? Math.round((completed / total) * 100) : 0;
            return [task.id, { title: primary.title, progress }] as const;
          } catch (e) {
            console.error('HomeScreen: goal info load failed for task', task.id, e);
            return [task.id, null] as const;
          }
        })
      );
      if (!cancelled) {
        setGoalInfoByTask(Object.fromEntries(entries));
      }
    }

    loadGoalInfo();
    return () => { cancelled = true; };
  }, [tasks]);

  const deckCards = useMemo((): DeckCardDisplay[] =>
    tasks.map((task) => {
      const container = containers.find((c) => c.id === task.containerId);
      const goalInfo = goalInfoByTask[task.id] ?? null;
      return {
        taskId: task.id, containerId: task.containerId, title: task.title,
        containerName: container?.name ?? 'General',
        goalTitle: goalInfo?.title ?? null,
        goalProgress: goalInfo?.progress ?? null,
        contextSentence: null, // Phase 7: derive from goal target date
        flashNote: task.flashNote ?? null, skipCount: task.skipCount,
      };
    }), [tasks, containers, goalInfoByTask]);

  const remaining = deckCards.length - deckIndex;
  const currentCard = deckCards[deckIndex] ?? null;
  const isDeckEmpty = !tasksLoading && remaining <= 0;

  const todayLabel = useMemo(() =>
    new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' }), []);

  const advanceDeck = () => setDeckIndex((i) => i + 1);

  const recordAction = (card: DeckCardDisplay, action: SessionAction['action']) =>
    setSessionHistory((prev) =>
      [{ taskId: card.taskId, title: card.title, containerName: card.containerName, action }, ...prev].slice(0, 20));

  const handleComplete = async () => {
    if (!currentCard || actionInProgress) return;
    setActionInProgress(true);
    try {
      await completeTask(currentCard.taskId);
      recordAction(currentCard, 'completed');

      // Check whether this completion just finished off any goal entirely.
      const newlyComplete = await goalRepository.getNewlyCompletableGoalsForTask(currentCard.taskId);

      if (newlyComplete.length > 0) {
        // Hold the deck here — advanceDeck() is called from resolveGoalPrompt
        // once all queued goals have been answered.
        setCompletionQueue(newlyComplete);
      } else {
        advanceDeck();
      }
    } catch (e) {
      console.error('complete failed', e);
    } finally {
      setActionInProgress(false);
    }
  };

  // Handles the user's answer to "Have you forgotten anything?" for the
  // goal currently at the front of completionQueue.
  const resolveGoalPrompt = async (confirmed: boolean) => {
    const goal = completionQueue[0];
    if (!goal) return;

    if (confirmed) {
      try {
        await goalRepository.updateGoalState(goal.id, 'completed');
        // Phase 7: createAchievement(...) + medal + celebration animation
        // belong here once that layer exists. Intentionally not built yet.
      } catch (e) {
        console.error('HomeScreen: failed to mark goal completed', e);
      }
    }
    // If declined, goal stays 'active' — no write needed, user can add
    // more tasks to it later from the Goals screen.

    const rest = completionQueue.slice(1);
    setCompletionQueue(rest);
    if (rest.length === 0) {
      advanceDeck();
    }
  };

  const handleSkip = async () => {
    if (!currentCard || actionInProgress) return;
    setActionInProgress(true);
    try { await skipTask(currentCard.taskId); recordAction(currentCard, 'skipped'); advanceDeck(); }
    catch (e) { console.error('skip failed', e); }
    finally { setActionInProgress(false); }
  };

  const handleMove = async () => {
    if (!currentCard || actionInProgress) return;
    setActionInProgress(true);
    try { await moveTask(currentCard.taskId); recordAction(currentCard, 'moved'); advanceDeck(); }
    catch (e) { console.error('move failed', e); }
    finally { setActionInProgress(false); }
  };

  const handleOpenTask = () => {
    if (!currentCard) return;
    navigation.navigate('TaskScreen', { taskId: currentCard.taskId, containerId: currentCard.containerId });
  };

  const actionIcon = (a: SessionAction['action']) =>
    a === 'completed' ? '✓' : a === 'moved' ? '↷' : '→';

  const actionColor = (a: SessionAction['action']) =>
    a === 'completed' ? colors.complete : a === 'moved' ? colors.warn : colors.ash;

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* BASE LAYER — Containers, persistent, always rendered underneath */}
      <View style={[StyleSheet.absoluteFill, { zIndex: 0 }]}>
        <ContainersBaseLayer onSelectContainer={setSelectedContainerId} onRequestDeck={hideContainers} />
      </View>

      {/* OVERLAY — task deck, slides away on swipe up / toggle */}
      <Animated.View
        style={[styles.overlay, { transform: [{ translateY }] }]}
        {...panResponder.panHandlers}
      >
        <View style={styles.container}>
          <View style={styles.header}>
            <Pressable style={({ pressed }) => [styles.headerButton, pressed && styles.pressedSubtle]} accessibilityLabel="Open profile">
              <View style={styles.profileDot} />
            </Pressable>
            <Text style={styles.dateLabel}>{todayLabel}</Text>
            <Pressable
              style={({ pressed }) => [styles.containersToggle, pressed && styles.pressedSubtle]}
              onPress={toggleContainers}
              accessibilityLabel="Toggle containers view"
            >
              <Text style={styles.containersToggleLabel}>
                {containersVisible ? 'Deck' : 'Containers'}
              </Text>
            </Pressable>
          </View>

          <View style={styles.stackArea}>
            {tasksLoading && (
              <View style={styles.center}>
                <ActivityIndicator color={colors.accent} size="small" />
              </View>
            )}

            {isDeckEmpty && (
              <ScrollView contentContainerStyle={styles.emptyContent} showsVerticalScrollIndicator={false}>
                <Text style={styles.emptyTitle}>All done for today</Text>
                {sessionHistory.length > 0 && (
                  <View style={styles.historySection}>
                    <Text style={styles.historyHeader}>THIS SESSION</Text>
                    {sessionHistory.map((item, i) => (
                      <View key={i} style={styles.historyRow}>
                        <Text style={[styles.historyIcon, { color: actionColor(item.action) }]}>
                          {actionIcon(item.action)}
                        </Text>
                        <View style={styles.historyText}>
                          <Text style={styles.historyTitle} numberOfLines={1}>{item.title}</Text>
                          <Text style={styles.historyContainer}>{item.containerName.toUpperCase()}</Text>
                        </View>
                      </View>
                    ))}
                  </View>
                )}
              </ScrollView>
            )}

            {!tasksLoading && !isDeckEmpty && currentCard && (
              <View style={styles.cardStackWrapper}>
                {remaining >= 3 && <View style={[styles.ghostCard, styles.ghostCardBack]} />}
                {remaining >= 2 && <View style={[styles.ghostCard, styles.ghostCardMid]} />}

                <Animated.View style={{ transform: [{ translateX: cardTranslateX }] }} {...cardPanResponder.panHandlers}>
                  <Pressable onPress={handleOpenTask} disabled={actionInProgress}
                    style={({ pressed }) => [styles.card, pressed && styles.pressedCard]}>
                    <View style={styles.eyebrowRow}>
                      <View style={styles.containerTag}>
                        <Text style={styles.containerTagText}>{currentCard.containerName.toUpperCase()}</Text>
                      </View>
                      {currentCard.skipCount > 0 && (
                        <Text style={styles.skipIndicator}>Skipped {currentCard.skipCount}×</Text>
                      )}
                    </View>

                    <Text style={styles.taskTitle}>{currentCard.title}</Text>

                    {currentCard.goalTitle && (
                      <Text style={styles.goalLine}>
                        → {currentCard.goalTitle}
                        {typeof currentCard.goalProgress === 'number' ? `  ·  ${currentCard.goalProgress}%` : ''}
                      </Text>
                    )}
                    {currentCard.contextSentence && <Text style={styles.context}>{currentCard.contextSentence}</Text>}
                    {currentCard.flashNote && (
                      <View style={styles.flashNoteBox}>
                        <Text style={styles.flashNoteText}>{currentCard.flashNote}</Text>
                      </View>
                    )}

                    <View style={styles.divider} />

                    <View style={styles.actionsRow}>
                      <Pressable onPress={handleSkip} disabled={actionInProgress}
                        style={({ pressed }) => [styles.actionGhost, pressed && styles.pressedSubtle]}>
                        <Text style={styles.skipLabel}>Skip</Text>
                      </Pressable>
                      <Pressable onPress={handleMove} disabled={actionInProgress}
                        style={({ pressed }) => [styles.actionGhost, pressed && styles.pressedSubtle]}>
                        <Text style={styles.moveLabel}>Move</Text>
                      </Pressable>
                      <Pressable onPress={handleComplete} disabled={actionInProgress}
                        style={({ pressed }) => [styles.actionPrimary, pressed && styles.pressedPrimary, actionInProgress && styles.actionDisabled]}>
                        {actionInProgress
                          ? <ActivityIndicator color={colors.onAccent} size="small" />
                          : <Text style={styles.actionPrimaryLabel}>Complete</Text>}
                      </Pressable>
                    </View>
                  </Pressable>
                </Animated.View>
              </View>
            )}
          </View>
        </View>

        <Pressable style={({ pressed }) => [styles.fab, pressed && styles.fabPressed]}
          onPress={() => setModalVisible(true)} accessibilityLabel="Add task">
          <Text style={styles.fabLabel}>+</Text>
        </Pressable>
      </Animated.View>

      <CreateTaskModal visible={modalVisible} onClose={() => setModalVisible(false)} onTaskCreated={() => setDeckIndex(0)} />

      {completionQueue.length > 0 && (
        <GoalCompletionPrompt
          visible
          goalTitle={completionQueue[0].title}
          onConfirm={() => resolveGoalPrompt(true)}
          onDecline={() => resolveGoalPrompt(false)}
        />
      )}

      <ContainerScreen
        visible={!!selectedContainerId}
        containerId={selectedContainerId ?? ''}
        onClose={() => setSelectedContainerId(null)}
      />
    </SafeAreaView>
  );
};

function createStyles(colors: ColorTokens, theme: ThemeName) {
  return StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: colors.bg },
    overlay: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: colors.bg,
      zIndex: 1,
      elevation: 4,
    },

    container: { flex: 1, paddingHorizontal: SPACING.lg },
    center: { alignItems: 'center', justifyContent: 'center', paddingVertical: SPACING.xxl },

    header: { flexDirection: 'row', alignItems: 'center', paddingTop: SPACING.md, paddingBottom: SPACING.base },
    headerButton: { width: 36, height: 36, borderRadius: RADIUS.pill, backgroundColor: colors.mist, alignItems: 'center', justifyContent: 'center' },
    profileDot: { width: 14, height: 14, borderRadius: RADIUS.pill, backgroundColor: colors.accent, opacity: 0.85 },
    dateLabel: { ...TYPE.dateLabel, color: colors.ash, flex: 1, marginLeft: SPACING.sm },

    containersToggle: { paddingHorizontal: SPACING.md, height: 36, borderRadius: RADIUS.pill, backgroundColor: colors.mist, alignItems: 'center', justifyContent: 'center' },
    containersToggleLabel: { fontSize: 12, fontWeight: '600', color: colors.accent },

    stackArea: { flex: 1, justifyContent: 'center' },

    emptyContent: { flexGrow: 1, justifyContent: 'center', paddingBottom: SPACING.xxl },
    emptyTitle: { fontSize: 18, color: colors.ash, fontWeight: '400', textAlign: 'center', marginBottom: SPACING.xl },

    historySection: { marginTop: SPACING.base },
    historyHeader: { fontSize: 11, fontWeight: '600', letterSpacing: 1.1, color: colors.ash, marginBottom: SPACING.md },
    historyRow: { flexDirection: 'row', alignItems: 'flex-start', gap: SPACING.md, paddingVertical: SPACING.sm, borderBottomWidth: 1, borderBottomColor: colors.mist },
    historyIcon: { fontSize: 14, fontWeight: '600', width: 16, marginTop: 2 },
    historyText: { flex: 1 },
    historyTitle: { fontSize: 14, color: colors.ink },
    historyContainer: { fontSize: 11, color: colors.ash, letterSpacing: 0.8, marginTop: 2 },

    cardStackWrapper: { position: 'relative' },
    ghostCard: { position: 'absolute', left: 0, right: 0, borderRadius: RADIUS.lg, backgroundColor: colors.mist },
    ghostCardBack: { top: 10, bottom: -10, left: SPACING.base, right: SPACING.base, opacity: theme === 'dark' ? 0.28 : 0.35, transform: [{ scale: 0.94 }] },
    ghostCardMid: { top: 5, bottom: -5, left: SPACING.sm, right: SPACING.sm, opacity: theme === 'dark' ? 0.52 : 0.65, transform: [{ scale: 0.97 }] },

    card: { backgroundColor: colors.card, borderRadius: RADIUS.lg, padding: SPACING.lg, ...getCardElevation(theme) },
    pressedCard: { opacity: 0.97 },
    eyebrowRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.base },
    containerTag: { backgroundColor: colors.accent, paddingHorizontal: SPACING.sm, paddingVertical: 4, borderRadius: RADIUS.sm },
    containerTagText: { ...TYPE.eyebrow, color: colors.onAccent },
    skipIndicator: { fontSize: 12, color: colors.ash },

    taskTitle: { ...TYPE.taskTitle, color: colors.ink, marginBottom: SPACING.sm },
    goalLine: { ...TYPE.goalLine, color: colors.accent, marginBottom: SPACING.md },
    context: { ...TYPE.context, color: colors.ash, marginBottom: SPACING.base },
    flashNoteBox: { backgroundColor: colors.bg, borderRadius: RADIUS.sm, borderWidth: 1, borderColor: colors.mist, borderStyle: 'dashed', padding: SPACING.md, marginBottom: SPACING.base },
    flashNoteText: { ...TYPE.flashNote, color: colors.ink },
    divider: { height: 1, backgroundColor: colors.mist, marginVertical: SPACING.base },

    actionsRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.base },
    actionGhost: { paddingVertical: SPACING.sm, paddingHorizontal: SPACING.md },
    skipLabel: { ...TYPE.actionLabel, color: colors.warn },
    moveLabel: { ...TYPE.actionLabel, color: colors.ash },
    actionPrimary: { marginLeft: 'auto', backgroundColor: colors.complete, paddingVertical: SPACING.sm, paddingHorizontal: SPACING.lg, borderRadius: RADIUS.pill, minWidth: 100, alignItems: 'center' },
    pressedPrimary: { opacity: 0.85 },
    actionDisabled: { opacity: 0.6 },
    pressedSubtle: { opacity: 0.6 },
    actionPrimaryLabel: { ...TYPE.actionLabel, color: colors.onAccent },

    fab: { position: 'absolute', bottom: SPACING.xxl, right: SPACING.lg, width: 56, height: 56, borderRadius: 28, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 8 },
    fabPressed: { opacity: 0.82 },
    fabLabel: { fontSize: 32, color: colors.onAccent, lineHeight: 36, fontWeight: '300', marginTop: -2 },
  });
}

export default HomeScreen;
