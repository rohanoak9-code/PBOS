// src/screens/GoalScreen.tsx
// Goals Screen — Meaning Layer
// Shows all goals with task progress counts grouped by state.
// No progress bars. Honest observation: "3 of 8 tasks complete."

import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { GoalsStackScreenProps } from '@navigation/types';
import { RADIUS, SPACING, TYPE, getCardElevation } from '@theme/tokens';
import type { ColorTokens, ThemeName } from '@theme/tokens';
import { useThemeColors, useThemeStore } from '@stores/themeStore';
import * as goalRepository from '@repositories/goalRepository';
import JourneySetupScreen from './JourneySetupScreen';
import { useTaskStore } from '@stores/taskStore';
import { useContainerStore } from '@stores/containerStore';
import type { Goal } from '@db/types';

// ── Constants ─────────────────────────────────────────────────────────────────

const V1_USER_ID = 'user_001';

// ── Types ─────────────────────────────────────────────────────────────────────

interface GoalWithProgress extends Goal {
  completed: number;
  total: number;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatTargetDate(dateStr: string | null): string {
  if (!dateStr) return 'No target date';
  const d = new Date(dateStr);
  return d.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
}

function stateLabel(state: Goal['state']): string {
  switch (state) {
    case 'active': return 'Active';
    case 'paused': return 'Paused';
    case 'completed': return 'Completed';
    case 'abandoned': return 'Abandoned';
    default: return state;
  }
}

// ============================================================================
// GOAL CARD
// ============================================================================

interface GoalCardProps {
  goal: GoalWithProgress;
  onPress: () => void;
  colors: ColorTokens;
  theme: ThemeName;
  styles: ReturnType<typeof createStyles>;
}

const GoalCard: React.FC<GoalCardProps> = ({ goal, onPress, colors, theme, styles }) => {
  const progressText = goal.total > 0
    ? `${goal.completed} of ${goal.total} task${goal.total !== 1 ? 's' : ''} complete`
    : 'No tasks linked';

  const isComplete = goal.state === 'completed';

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.goalCard,
        pressed && styles.pressedCard,
      ]}
    >
      <View style={styles.goalCardTop}>
        <Text style={[styles.goalTitle, isComplete && styles.goalTitleDim]}>
          {goal.title}
        </Text>
        {goal.state !== 'active' && (
          <View style={[
            styles.stateBadge,
            goal.state === 'completed' && styles.stateBadgeComplete,
            goal.state === 'paused' && styles.stateBadgePaused,
          ]}>
            <Text style={styles.stateBadgeText}>{stateLabel(goal.state)}</Text>
          </View>
        )}
      </View>

      {goal.identity && <Text style={styles.progressText}>{goal.identity}</Text>}
      {(goal.targetHours != null || goal.targetTasks != null) && (
        <Text style={styles.targetDate}>
          Target · {[goal.targetHours != null && `${goal.targetHours} hours`, goal.targetTasks != null && `${goal.targetTasks} tasks`].filter(Boolean).join(' · ')}
        </Text>
      )}
      <Text style={styles.targetDate}>{formatTargetDate(goal.targetDate)}</Text>

      <View style={styles.progressRow}>
        <Text style={[
          styles.progressText,
          goal.completed > 0 && styles.progressTextActive,
        ]}>
          {progressText}
        </Text>
        {goal.total > 0 && (
          <Text style={styles.progressFraction}>
            {goal.completed}/{goal.total}
          </Text>
        )}
      </View>
    </Pressable>
  );
};

// ============================================================================
// GOALS SCREEN
// ============================================================================

export const GoalScreen: React.FC<GoalsStackScreenProps<'GoalScreen'>> = ({
  navigation,
}) => {
  const colors = useThemeColors();
  const theme = useThemeStore((s) => s.theme);
  const styles = useMemo(() => createStyles(colors, theme), [colors, theme]);

  const [goalsWithProgress, setGoalsWithProgress] = useState<GoalWithProgress[]>([]);
  const [settingUp, setSettingUp] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadGoals();
  }, []);

  // Also reload when screen comes back into focus
  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', loadGoals);
    return unsubscribe;
  }, [navigation]);

  async function loadGoals() {
    setLoading(true);
    try {
      const allGoals = await goalRepository.getGoalsForUser(V1_USER_ID);
      const withProgress = await Promise.all(
        allGoals.map(async (g) => {
          const { completed, total } = await goalRepository.calculateGoalProgress(g.id);
          return { ...g, completed, total };
        })
      );
      setGoalsWithProgress(withProgress);
    } catch (e) {
      console.error('GoalScreen: load failed', e);
    } finally {
      setLoading(false);
    }
  }

  const activeGoals = goalsWithProgress.filter((g) => g.state === 'active');
  const pausedGoals = goalsWithProgress.filter((g) => g.state === 'paused');
  const completedGoals = goalsWithProgress.filter((g) => g.state === 'completed');

  const handleGoalPress = (goal: GoalWithProgress) => {
    navigation.navigate('GoalScreen', { goalId: goal.id });
  };

  if (settingUp) {
    return <JourneySetupScreen onCancel={() => setSettingUp(false)} onSaved={() => {
      setSettingUp(false);
      loadGoals();
      useTaskStore.getState().loadDeckForUser(V1_USER_ID);
      useTaskStore.getState().loadAllTasksForUser(V1_USER_ID);
      useContainerStore.getState().loadContainers(V1_USER_ID);
    }} />;
  }

  const setupButton = (
    <Pressable accessibilityRole="button" onPress={() => setSettingUp(true)} style={{ paddingVertical: SPACING.base }}>
      <Text style={{ ...TYPE.actionLabel, color: colors.ink }}>Set up my journey</Text>
    </Pressable>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.center}>
          <ActivityIndicator color={colors.accent} size="small" />
        </View>
      </SafeAreaView>
    );
  }

  if (goalsWithProgress.length === 0) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.center}>
          <Text style={styles.emptyText}>No goals yet</Text>
          {setupButton}
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {!goalsWithProgress.some((goal) => goal.identity) && setupButton}
        {activeGoals.length > 0 && (
          <Section label="Active" styles={styles}>
            {activeGoals.map((g) => (
              <GoalCard
                key={g.id}
                goal={g}
                onPress={() => handleGoalPress(g)}
                colors={colors}
                theme={theme}
                styles={styles}
              />
            ))}
          </Section>
        )}

        {pausedGoals.length > 0 && (
          <Section label="Paused" styles={styles}>
            {pausedGoals.map((g) => (
              <GoalCard
                key={g.id}
                goal={g}
                onPress={() => handleGoalPress(g)}
                colors={colors}
                theme={theme}
                styles={styles}
              />
            ))}
          </Section>
        )}

        {completedGoals.length > 0 && (
          <Section label="Completed" styles={styles}>
            {completedGoals.map((g) => (
              <GoalCard
                key={g.id}
                goal={g}
                onPress={() => handleGoalPress(g)}
                colors={colors}
                theme={theme}
                styles={styles}
              />
            ))}
          </Section>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

// ── Section wrapper ───────────────────────────────────────────────────────────

const Section: React.FC<{
  label: string;
  styles: ReturnType<typeof createStyles>;
  children: React.ReactNode;
}> = ({ label, styles, children }) => (
  <View style={styles.section}>
    <Text style={styles.sectionLabel}>{label.toUpperCase()}</Text>
    {children}
  </View>
);

// ============================================================================
// STYLES
// ============================================================================

function createStyles(colors: ColorTokens, theme: ThemeName) {
  return StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: colors.bg },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    emptyText: { fontSize: 16, color: colors.ash },

    scroll: { flex: 1 },
    scrollContent: {
      paddingHorizontal: SPACING.lg,
      paddingTop: SPACING.base,
      paddingBottom: SPACING.xxl,
    },

    section: { marginBottom: SPACING.lg },
    sectionLabel: {
      fontSize: 11,
      fontWeight: '600',
      letterSpacing: 1.1,
      color: colors.ash,
      marginBottom: SPACING.sm,
    },

    goalCard: {
      backgroundColor: colors.card,
      borderRadius: RADIUS.lg,
      padding: SPACING.base,
      marginBottom: SPACING.sm,
      ...getCardElevation(theme),
    },
    pressedCard: { opacity: 0.92 },

    goalCardTop: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      marginBottom: SPACING.xs,
      gap: SPACING.sm,
    },

    goalTitle: {
      ...TYPE.goalLine,
      color: colors.ink,
      flex: 1,
      fontSize: 16,
      fontWeight: '500',
    },
    goalTitleDim: { opacity: 0.6 },

    stateBadge: {
      paddingHorizontal: SPACING.sm,
      paddingVertical: 3,
      borderRadius: RADIUS.pill,
      backgroundColor: colors.mist,
    },
    stateBadgeComplete: { backgroundColor: colors.complete + '33' },
    stateBadgePaused: { backgroundColor: colors.warn + '33' },
    stateBadgeText: {
      fontSize: 11,
      fontWeight: '600',
      color: colors.ash,
    },

    targetDate: {
      fontSize: 12,
      color: colors.ash,
      marginBottom: SPACING.sm,
    },

    progressRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    progressText: {
      fontSize: 13,
      color: colors.ash,
    },
    progressTextActive: {
      color: colors.complete,
    },
    progressFraction: {
      fontSize: 13,
      fontWeight: '600',
      color: colors.accent,
    },
  });
}

export default GoalScreen;
