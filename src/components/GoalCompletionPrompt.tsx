// src/components/GoalCompletionPrompt.tsx
//
// "Have you forgotten anything?" — the goal completion confirmation.
//
// Locked rule (implicit completion path): when every task linked to an
// active goal becomes complete, ask before marking the goal done. This is
// NOT a celebration screen — celebrations/medals/achievement records are
// Phase 7. This component only asks the question and reports the answer.
//
// Deliberately has NO backdrop-tap-dismiss and NO X button. The locked
// design treats this as a real question requiring a real answer, not a
// dismissible notification — declining ("Wait, I missed something") is
// itself a valid, explicit answer that keeps the goal active.

import React, { useMemo } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { RADIUS, SPACING } from '@theme/tokens';
import { useThemeColors } from '@stores/themeStore';

interface GoalCompletionPromptProps {
  visible: boolean;
  goalTitle: string;
  onConfirm: () => void;  // "No, I'm done" — goal becomes completed
  onDecline: () => void;  // "Wait, I missed something" — goal stays active
}

export const GoalCompletionPrompt: React.FC<GoalCompletionPromptProps> = ({
  visible,
  goalTitle,
  onConfirm,
  onDecline,
}) => {
  const colors = useThemeColors();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={() => {}}>{/* Android back press intentionally does nothing — see design note above */}
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Text style={styles.eyebrow}>GOAL COMPLETE?</Text>

          <Text style={styles.goalTitle}>{goalTitle}</Text>

          <Text style={styles.question}>
            Every task linked to this goal is done.{'\n'}
            Have you forgotten anything?
          </Text>

          <View style={styles.buttonColumn}>
            <Pressable
              onPress={onConfirm}
              style={({ pressed }) => [
                styles.primaryButton,
                pressed && styles.pressedPrimary,
              ]}
            >
              <Text style={styles.primaryLabel}>No, I'm done</Text>
            </Pressable>

            <Pressable
              onPress={onDecline}
              style={({ pressed }) => [
                styles.secondaryButton,
                pressed && styles.pressedSecondary,
              ]}
            >
              <Text style={styles.secondaryLabel}>Wait, I missed something</Text>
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
      color: colors.accent,
      marginBottom: SPACING.sm,
    },
    goalTitle: {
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
      backgroundColor: colors.complete,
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

export default GoalCompletionPrompt;
