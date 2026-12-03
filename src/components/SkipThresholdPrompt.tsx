// src/components/SkipThresholdPrompt.tsx
//
// "Continue or put on Hold?" — fires when a task reaches SKIP_THRESHOLD skips.
//
// Locked rules:
//   - No "abandon permanently" option — Hold and Abandon are the same state,
//     but the UI uses "Hold" language because this is a living task the user
//     keeps declining, not something they've decided to delete.
//   - No backdrop-tap-dismiss, no X button, no Android back dismiss.
//     Same reasoning as GoalCompletionPrompt — this is a real question, not
//     a notification that can be waved away.
//   - "Continue" resets the skip counter (so prompt doesn't fire immediately
//     on the very next skip).
//   - "Put on Hold" removes the task from the active deck entirely. It moves
//     to the archive and can be resurrected later (Phoenix event, Phase 7+).

import React, { useMemo } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { RADIUS, SPACING } from '@theme/tokens';
import { useThemeColors } from '@stores/themeStore';

interface SkipThresholdPromptProps {
  visible: boolean;
  taskTitle: string;
  skipCount: number;
  onContinue: () => void;  // reset skip counter, keep in deck
  onHold: () => void;       // move to archive, remove from deck
}

export const SkipThresholdPrompt: React.FC<SkipThresholdPromptProps> = ({
  visible,
  taskTitle,
  skipCount,
  onContinue,
  onHold,
}) => {
  const colors = useThemeColors();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={() => {}}
    >
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Text style={styles.eyebrow}>SKIPPED {skipCount} TIMES</Text>

          <Text style={styles.taskTitle} numberOfLines={3}>{taskTitle}</Text>

          <Text style={styles.question}>
            You've skipped this task {skipCount} times.{'\n'}
            Would you like to keep it or put it on hold?
          </Text>

          <View style={styles.buttonColumn}>
            <Pressable
              onPress={onContinue}
              style={({ pressed }) => [
                styles.primaryButton,
                pressed && styles.pressedPrimary,
              ]}
            >
              <Text style={styles.primaryLabel}>Keep it — I'll get to it</Text>
            </Pressable>

            <Pressable
              onPress={onHold}
              style={({ pressed }) => [
                styles.secondaryButton,
                pressed && styles.pressedSecondary,
              ]}
            >
              <Text style={styles.secondaryLabel}>Put on Hold</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
};

function createStyles(colors: ReturnType<typeof useThemeColors>) {
  return StyleSheet.create({
    overlay: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.65)',
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: SPACING.lg,
    },
    card: {
      width: '100%',
      maxWidth: 360,
      backgroundColor: colors.card,
      borderRadius: RADIUS.lg,
      padding: SPACING.lg,
    },
    eyebrow: {
      fontSize: 11,
      fontWeight: '600',
      letterSpacing: 1.1,
      color: colors.warn,
      marginBottom: SPACING.sm,
    },
    taskTitle: {
      fontSize: 19,
      fontWeight: '600',
      color: colors.ink,
      marginBottom: SPACING.base,
    },
    question: {
      fontSize: 14,
      lineHeight: 20,
      color: colors.ash,
      marginBottom: SPACING.lg,
    },
    buttonColumn: {
      gap: SPACING.sm,
    },
    primaryButton: {
      backgroundColor: colors.accent,
      borderRadius: RADIUS.pill,
      paddingVertical: SPACING.base,
      alignItems: 'center',
    },
    pressedPrimary: { opacity: 0.85 },
    primaryLabel: {
      fontSize: 15,
      fontWeight: '600',
      color: colors.onAccent,
    },
    secondaryButton: {
      borderRadius: RADIUS.pill,
      paddingVertical: SPACING.base,
      alignItems: 'center',
    },
    pressedSecondary: { opacity: 0.6 },
    secondaryLabel: {
      fontSize: 14,
      fontWeight: '500',
      color: colors.ash,
    },
  });
}

export default SkipThresholdPrompt;
