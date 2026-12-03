// src/screens/TaskScreen.tsx
// Task Detail Screen — Execution Layer
//
// Reached from Home, Goals, or Containers (shared TaskScreenParams type).
// Shows the full picture for one task: container, ALL linked goals (not
// just the primary one shown on the Home card), flash note, skip/move
// history, and the same Complete/Skip/Move actions as Home.
//
// On any action, navigates back automatically — this screen doesn't manage
// its own deck, it's a detail view, not another execution surface.

import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator, Pressable, SafeAreaView, ScrollView,
  StyleSheet, Text, View,
} from 'react-native';
import type { TaskScreenParams } from '@navigation/types';
import { RADIUS, SPACING, TYPE, getCardElevation } from '@theme/tokens';
import type { ColorTokens, ThemeName } from '@theme/tokens';
import { useThemeColors, useThemeStore } from '@stores/themeStore';
import { useTaskStore } from '@stores/taskStore';
import * as containerRepository from '@repositories/containerRepository';
import * as goalRepository from '@repositories/goalRepository';
import type { Task, Container, Goal } from '@db/types';
import { GoalCompletionPrompt } from '../components/GoalCompletionPrompt';

interface TaskScreenProps {
  route: { params: TaskScreenParams };
  navigation: { goBack: () => void };
}

interface LinkedGoalDisplay {
  goal: Goal;
  completed: number;
  total: number;
  percentage: number;
}

export const TaskScreen: React.FC<TaskScreenProps> = ({ route, navigation }) => {
  const { taskId } = route.params;
  const colors = useThemeColors();
  const theme = useThemeStore((s) => s.theme);
  const styles = useMemo(() => createStyles(colors, theme), [colors, theme]);

  const tasks = useTaskStore((s) => s.tasks);
  const completeTask = useTaskStore((s) => s.completeTask);
  const skipTask = useTaskStore((s) => s.skipTask);
  const moveTask = useTaskStore((s) => s.moveTask);

  const [container, setContainer] = useState<Container | null>(null);
  const [linkedGoals, setLinkedGoals] = useState<LinkedGoalDisplay[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionInProgress, setActionInProgress] = useState(false);
  const [completionQueue, setCompletionQueue] = useState<Goal[]>([]);

  // Task is read from the already-loaded taskStore.tasks rather than a
  // fresh DB query — it's already in memory and this keeps it reactive
  // to store updates (e.g. if Complete is pressed elsewhere).
  const task: Task | undefined = tasks.find((t) => t.id === taskId);

  useEffect(() => {
    if (!task) {
      setLoading(false);
      return;
    }
    (async () => {
      setLoading(true);
      try {
        const c = await containerRepository.getContainerById(task.containerId);
        setContainer(c);

        const goals = await goalRepository.getGoalsForTask(task.id);
        const withProgress = await Promise.all(
          goals.map(async (g) => {
            const { completed, total } = await goalRepository.calculateGoalProgress(g.id);
            const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
            return { goal: g, completed, total, percentage };
          })
        );
        setLinkedGoals(withProgress);
      } catch (e) {
        console.error('TaskScreen: load failed', e);
      } finally {
        setLoading(false);
      }
    })();
  }, [task?.id]);

  const handleComplete = async () => {
    if (!task || actionInProgress) return;
    setActionInProgress(true);
    try {
      await completeTask(task.id);
      const newlyComplete = await goalRepository.getNewlyCompletableGoalsForTask(task.id);
      if (newlyComplete.length > 0) {
        // Hold here — navigation.goBack() happens from resolveGoalPrompt
        // once all queued goals have been answered.
        setCompletionQueue(newlyComplete);
        setActionInProgress(false);
      } else {
        navigation.goBack();
      }
    } catch (e) {
      console.error('TaskScreen: complete failed', e);
      setActionInProgress(false);
    }
  };

  const resolveGoalPrompt = async (confirmed: boolean) => {
    const goal = completionQueue[0];
    if (!goal) return;

    if (confirmed) {
      try {
        await goalRepository.updateGoalState(goal.id, 'completed');
        // Phase 7: createAchievement(...) + medal + celebration belong here.
      } catch (e) {
        console.error('TaskScreen: failed to mark goal completed', e);
      }
    }

    const rest = completionQueue.slice(1);
    setCompletionQueue(rest);
    if (rest.length === 0) {
      navigation.goBack();
    }
  };

  const handleSkip = async () => {
    if (!task || actionInProgress) return;
    setActionInProgress(true);
    try { await skipTask(task.id); navigation.goBack(); }
    catch (e) { console.error('TaskScreen: skip failed', e); setActionInProgress(false); }
  };

  const handleMove = async () => {
    if (!task || actionInProgress) return;
    setActionInProgress(true);
    try { await moveTask(task.id); navigation.goBack(); }
    catch (e) { console.error('TaskScreen: move failed', e); setActionInProgress(false); }
  };

  // Task not found (e.g. was completed/removed from deck before this screen
  // finished navigating) — show a quiet fallback rather than crashing.
  if (!task) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <Text style={styles.notFound}>This task is no longer available</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <ActivityIndicator color={colors.accent} size="small" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* Container tag */}
        {container && (
          <View style={styles.containerTag}>
            <Text style={styles.containerTagText}>{container.name.toUpperCase()}</Text>
          </View>
        )}

        {/* Title */}
        <Text style={styles.title}>{task.title}</Text>

        {/* All linked goals — full list, unlike Home card which shows only one */}
        {linkedGoals.length > 0 && (
          <View style={styles.goalsSection}>
            <Text style={styles.sectionLabel}>
              {linkedGoals.length === 1 ? 'LINKED GOAL' : 'LINKED GOALS'}
            </Text>
            {linkedGoals.map((lg) => (
              <View key={lg.goal.id} style={styles.goalRow}>
                <Text style={styles.goalTitle}>{lg.goal.title}</Text>
                <Text style={styles.goalProgress}>
                  {lg.completed} of {lg.total} task{lg.total !== 1 ? 's' : ''} complete
                  {lg.total > 0 ? `  ·  ${lg.percentage}%` : ''}
                </Text>
              </View>
            ))}
          </View>
        )}

        {/* Flash note */}
        {task.flashNote && (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>FLASH NOTE</Text>
            <View style={styles.flashNoteBox}>
              <Text style={styles.flashNoteText}>{task.flashNote}</Text>
            </View>
          </View>
        )}

        {/* Activity */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>ACTIVITY</Text>
          <View style={styles.activityRow}>
            <Text style={styles.activityLabel}>Skipped</Text>
            <Text style={styles.activityValue}>{task.skipCount} time{task.skipCount !== 1 ? 's' : ''}</Text>
          </View>
          <View style={styles.activityRow}>
            <Text style={styles.activityLabel}>Moved</Text>
            <Text style={styles.activityValue}>{task.moveCount} time{task.moveCount !== 1 ? 's' : ''}</Text>
          </View>
          {task.scheduledDate && (
            <View style={styles.activityRow}>
              <Text style={styles.activityLabel}>Scheduled for</Text>
              <Text style={styles.activityValue}>{task.scheduledDate}</Text>
            </View>
          )}
        </View>

        {/* Actions — only shown for active tasks */}
        {task.status === 'active' && (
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
        )}

        {task.status === 'completed' && (
          <View style={styles.completedBanner}>
            <Text style={styles.completedBannerText}>✓ Completed</Text>
          </View>
        )}
      </ScrollView>

      {completionQueue.length > 0 && (
        <GoalCompletionPrompt
          visible
          goalTitle={completionQueue[0].title}
          onConfirm={() => resolveGoalPrompt(true)}
          onDecline={() => resolveGoalPrompt(false)}
        />
      )}
    </SafeAreaView>
  );
};

function createStyles(colors: ColorTokens, theme: ThemeName) {
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.bg },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    notFound: { fontSize: 15, color: colors.ash },
    scroll: { padding: SPACING.lg, paddingBottom: SPACING.xxl },

    containerTag: {
      backgroundColor: colors.accent, alignSelf: 'flex-start',
      paddingHorizontal: SPACING.sm, paddingVertical: 4,
      borderRadius: RADIUS.sm, marginBottom: SPACING.base,
    },
    containerTagText: { ...TYPE.eyebrow, color: colors.onAccent },

    title: { ...TYPE.taskTitle, color: colors.ink, marginBottom: SPACING.lg },

    section: { marginBottom: SPACING.lg },
    goalsSection: { marginBottom: SPACING.lg },
    sectionLabel: {
      fontSize: 11, fontWeight: '600', letterSpacing: 1.1,
      color: colors.ash, marginBottom: SPACING.sm,
    },

    goalRow: {
      backgroundColor: colors.card, borderRadius: RADIUS.md,
      padding: SPACING.md, marginBottom: SPACING.xs,
      ...getCardElevation(theme),
    },
    goalTitle: { fontSize: 14, fontWeight: '500', color: colors.ink, marginBottom: 4 },
    goalProgress: { fontSize: 12, color: colors.accent },

    flashNoteBox: {
      backgroundColor: colors.card, borderRadius: RADIUS.sm,
      borderWidth: 1, borderColor: colors.mist, borderStyle: 'dashed',
      padding: SPACING.md,
    },
    flashNoteText: { ...TYPE.flashNote, color: colors.ink },

    activityRow: {
      flexDirection: 'row', justifyContent: 'space-between',
      paddingVertical: SPACING.xs,
      borderBottomWidth: 1, borderBottomColor: colors.mist,
    },
    activityLabel: { fontSize: 13, color: colors.ash },
    activityValue: { fontSize: 13, color: colors.ink, fontWeight: '500' },

    actionsRow: {
      flexDirection: 'row', alignItems: 'center', gap: SPACING.base,
      marginTop: SPACING.base,
    },
    actionGhost: { paddingVertical: SPACING.sm, paddingHorizontal: SPACING.md },
    skipLabel: { ...TYPE.actionLabel, color: colors.warn },
    moveLabel: { ...TYPE.actionLabel, color: colors.ash },
    actionPrimary: {
      marginLeft: 'auto', backgroundColor: colors.complete,
      paddingVertical: SPACING.sm, paddingHorizontal: SPACING.lg,
      borderRadius: RADIUS.pill, minWidth: 100, alignItems: 'center',
    },
    pressedPrimary: { opacity: 0.85 },
    actionDisabled: { opacity: 0.6 },
    pressedSubtle: { opacity: 0.6 },
    actionPrimaryLabel: { ...TYPE.actionLabel, color: colors.onAccent },

    completedBanner: {
      marginTop: SPACING.base, backgroundColor: colors.complete + '22',
      borderRadius: RADIUS.md, padding: SPACING.md, alignItems: 'center',
    },
    completedBannerText: { fontSize: 14, fontWeight: '600', color: colors.complete },
  });
}

export default TaskScreen;
