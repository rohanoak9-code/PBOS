// src/screens/GoalDetailScreen.tsx
// Goal Detail Screen - View goal, associated tasks, completion history
// Tap task → Task detail
// ⋮ menu → Edit/Archive goal

import React, { useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  ScrollView,
  Text,
  Pressable,
  ActivityIndicator,
} from 'react-native';
import type { ScreenProps } from '@navigation/types';
import { COLORS } from '@config/constants';
import type { Goal, Task } from '@db/types';

/**
 * Goal Detail Screen Structure:
 * 
 * ┌─ Header
 * │  ├─ Goal name
 * │  ├─ Deadline (e.g., "31 Oct")
 * │  └─ ⋮ menu (Edit, Archive)
 * ├─ Goal Description (if exists)
 * ├─ Goal Status Summary
 * │  └─ "2 of 3 tasks currently active"
 * └─ Tasks List (scrollable)
 *    ├─ Task name
 *    ├─ Completion count (e.g., "Completed 8 times")
 *    └─ Tap → Task detail
 */

interface GoalDetailScreenParams {
  goalId: string;
}

export const GoalDetailScreen: React.FC<
  ScreenProps<'TaskDetail'> // Using TaskDetail params, but this is navigation to goal
> = ({ navigation, route }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [goal, setGoal] = useState<Goal | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [taskCompletionCounts, setTaskCompletionCounts] = useState<Record<string, number>>({});

  const goalId = route.params.taskId; // Reusing taskId param for goalId temporarily

  useEffect(() => {
    loadGoalDetail();
  }, [goalId]);

  const loadGoalDetail = async () => {
    setIsLoading(true);
    try {
      // TODO: Load goal, tasks, completion counts
      // From goalRepository and taskRepository
      setIsLoading(false);
    } catch (error) {
      console.error('[GoalDetailScreen] Failed to load goal:', error);
      setIsLoading(false);
    }
  };

  const handleEditGoal = () => {
    // TODO: Navigate to edit goal screen (or show bottom sheet)
  };

  const handleArchiveGoal = async () => {
    // TODO: Show confirmation, archive goal
  };

  const handleTaskTap = (taskId: string) => {
    // Navigate to task detail
    // TODO: Navigate with task params
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.DARK.ACCENT} />
        </View>
      </SafeAreaView>
    );
  }

  if (!goal) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>Goal not found</Text>
        </View>
      </SafeAreaView>
    );
  }

  const activeTasksCount = tasks.filter((t) => t.status === 'scheduled').length;

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar
        barStyle="light-content"
        backgroundColor={COLORS.DARK.PRIMARY_BG}
      />

      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerContent}>
            <Text style={styles.goalName}>{goal.name}</Text>
            {goal.deadline && (
              <Text style={styles.deadline}>Deadline: {goal.deadline}</Text>
            )}
          </View>

          {/* Menu button */}
          <Pressable style={styles.menuButton} onPress={handleEditGoal}>
            <Text style={styles.menuButtonText}>⋮</Text>
          </Pressable>
        </View>

        {/* Content */}
        <ScrollView style={styles.content} contentContainerStyle={styles.contentPadding}>
          {/* Goal Description */}
          {goal.description && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Description</Text>
              <Text style={styles.description}>{goal.description}</Text>
            </View>
          )}

          {/* Goal Status */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Status</Text>
            <View style={styles.statusBox}>
              <Text style={styles.statusText}>
                {activeTasksCount} of {tasks.length} tasks currently active
              </Text>
            </View>
          </View>

          {/* Tasks */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Tasks in this Goal</Text>

            {tasks.length > 0 ? (
              <View style={styles.tasksList}>
                {tasks.map((task) => {
                  const completionCount = taskCompletionCounts[task.id] || 0;
                  return (
                    <Pressable
                      key={task.id}
                      style={styles.taskRow}
                      onPress={() => handleTaskTap(task.id)}
                    >
                      <View style={styles.taskContent}>
                        <Text style={styles.taskTitle}>{task.title}</Text>
                        <Text style={styles.taskCompletion}>
                          Completed {completionCount} time{completionCount !== 1 ? 's' : ''}
                        </Text>
                      </View>
                      <Text style={styles.taskArrow}>›</Text>
                    </Pressable>
                  );
                })}
              </View>
            ) : (
              <View style={styles.emptyTasksList}>
                <Text style={styles.emptyTasksText}>No tasks in this goal</Text>
              </View>
            )}
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
};

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.DARK.PRIMARY_BG,
  },

  container: {
    flex: 1,
    backgroundColor: COLORS.DARK.PRIMARY_BG,
  },

  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  emptyText: {
    fontSize: 14,
    color: COLORS.DARK.TEXT_SECONDARY,
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.DARK.BORDER,
  },

  headerContent: {
    flex: 1,
  },

  goalName: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.DARK.TEXT_PRIMARY,
    marginBottom: 4,
  },

  deadline: {
    fontSize: 12,
    color: COLORS.DARK.TEXT_SECONDARY,
  },

  menuButton: {
    paddingLeft: 12,
    paddingRight: 4,
    paddingVertical: 8,
  },

  menuButtonText: {
    fontSize: 20,
    color: COLORS.DARK.ACCENT,
  },

  content: {
    flex: 1,
  },

  contentPadding: {
    paddingHorizontal: 16,
    paddingVertical: 16,
  },

  section: {
    marginBottom: 24,
  },

  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.DARK.TEXT_MUTED,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 12,
  },

  description: {
    fontSize: 14,
    color: COLORS.DARK.TEXT_PRIMARY,
    lineHeight: 20,
  },

  statusBox: {
    backgroundColor: COLORS.DARK.SECONDARY_BG,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.DARK.BORDER,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },

  statusText: {
    fontSize: 14,
    color: COLORS.DARK.TEXT_PRIMARY,
    fontWeight: '500',
  },

  tasksList: {
    borderRadius: 8,
    overflow: 'hidden',
  },

  taskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.DARK.BORDER,
    backgroundColor: COLORS.DARK.SECONDARY_BG,
  },

  taskContent: {
    flex: 1,
  },

  taskTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.DARK.TEXT_PRIMARY,
    marginBottom: 4,
  },

  taskCompletion: {
    fontSize: 12,
    color: COLORS.DARK.TEXT_SECONDARY,
  },

  taskArrow: {
    fontSize: 18,
    color: COLORS.DARK.TEXT_SECONDARY,
    marginLeft: 8,
  },

  emptyTasksList: {
    paddingVertical: 20,
    alignItems: 'center',
  },

  emptyTasksText: {
    fontSize: 13,
    color: COLORS.DARK.TEXT_SECONDARY,
    fontStyle: 'italic',
  },
});

export default GoalDetailScreen;
