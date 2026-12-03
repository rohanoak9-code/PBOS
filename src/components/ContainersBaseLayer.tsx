// src/components/ContainersBaseLayer.tsx
// Containers — Organization Layer, embedded as Home's base layer (BTS 2)
//
// Replaces the old ContainersListScreen (deleted — see AppNavigator notes).
// Differences from the old screen:
//   - No repository calls, no local loading state, no navigation focus
//     listener. Reads useContainerStore().containers and
//     useTaskStore().allTasks directly and derives counts with useMemo.
//   - Counts update the instant a task is created/completed/skipped/moved
//     anywhere in the app, because it's reading the same in-memory state
//     those actions patch — not re-querying the database on screen focus.
//   - Takes an onSelectContainer callback instead of a navigation prop,
//     since it's no longer a routed screen (the Containers tab was removed;
//     Home is the only way to reach this view now).
//   - Takes an onRequestDeck callback — the floating "Deck" button at the
//     bottom lets the user return to the task deck from here, since the
//     deck's own toggle/swipe controls are off-screen while this is visible.

import React, { useMemo } from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, Pressable, View } from 'react-native';
import { RADIUS, SPACING, getCardElevation } from '@theme/tokens';
import type { ColorTokens, ThemeName } from '@theme/tokens';
import { useThemeColors, useThemeStore } from '@stores/themeStore';
import { useContainerStore } from '@stores/containerStore';
import { useTaskStore } from '@stores/taskStore';
import type { Container } from '@db/types';

interface ContainerWithCounts extends Container {
  activeCount: number;
  completedCount: number;
}

// ============================================================================
// CONTAINER CARD
// ============================================================================

const ContainerCard: React.FC<{
  container: ContainerWithCounts;
  onPress: () => void;
  colors: ColorTokens;
  theme: ThemeName;
  styles: ReturnType<typeof createStyles>;
}> = ({ container, onPress, colors, theme, styles }) => (
  <Pressable
    onPress={onPress}
    style={({ pressed }) => [styles.card, pressed && styles.pressedCard]}>
    <View style={styles.cardRow}>
      <View style={[styles.colorDot, { backgroundColor: container.color ?? colors.accent }]} />

      <View style={styles.cardContent}>
        <Text style={styles.containerName}>{container.name}</Text>
        {container.description ? (
          <Text style={styles.containerDesc} numberOfLines={1}>{container.description}</Text>
        ) : null}
      </View>

      <View style={styles.counts}>
        {container.completedCount > 0 && (
          <Text style={styles.completedCount}>{container.completedCount} done</Text>
        )}
        <Text style={styles.totalCount}>{container.activeCount} active</Text>
      </View>
    </View>
  </Pressable>
);

// ============================================================================
// CONTAINERS BASE LAYER
// ============================================================================

interface ContainersBaseLayerProps {
  onSelectContainer: (containerId: string) => void;
  onRequestDeck: () => void;
}

export const ContainersBaseLayer: React.FC<ContainersBaseLayerProps> = ({ onSelectContainer, onRequestDeck }) => {
  const colors = useThemeColors();
  const theme = useThemeStore((s) => s.theme);
  const styles = useMemo(() => createStyles(colors, theme), [colors, theme]);

  const containers = useContainerStore((s) => s.containers);
  const allTasks = useTaskStore((s) => s.allTasks);

  const containersWithCounts = useMemo((): ContainerWithCounts[] =>
    containers.map((c) => {
      const tasksInContainer = allTasks.filter((t) => t.containerId === c.id);
      return {
        ...c,
        activeCount: tasksInContainer.filter((t) => t.status === 'active').length,
        completedCount: tasksInContainer.filter((t) => t.status === 'completed').length,
      };
    }), [containers, allTasks]);

  if (containersWithCounts.length === 0) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.center}>
          <Text style={styles.emptyText}>No containers yet</Text>
        </View>
        <Pressable
          style={({ pressed }) => [styles.deckButton, pressed && styles.pressedCard]}
          onPress={onRequestDeck}
          accessibilityLabel="Back to deck"
        >
          <Text style={styles.deckButtonLabel}>Deck</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <Text style={styles.screenTitle}>Containers</Text>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {containersWithCounts.map((c) => (
          <ContainerCard
            key={c.id}
            container={c}
            onPress={() => onSelectContainer(c.id)}
            colors={colors}
            theme={theme}
            styles={styles}
          />
        ))}
      </ScrollView>

      <Pressable
        style={({ pressed }) => [styles.deckButton, pressed && styles.pressedCard]}
        onPress={onRequestDeck}
        accessibilityLabel="Back to deck"
      >
        <Text style={styles.deckButtonLabel}>Deck</Text>
      </Pressable>
    </SafeAreaView>
  );
};

// ============================================================================
// STYLES
// ============================================================================

function createStyles(colors: ColorTokens, theme: ThemeName) {
  return StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: colors.bg },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    emptyText: { fontSize: 16, color: colors.ash },

    screenTitle: { fontSize: 24, fontWeight: '600', color: colors.ink, paddingHorizontal: SPACING.lg, paddingTop: SPACING.md, paddingBottom: SPACING.sm },

    scroll: { flex: 1 },
    scrollContent: {
      paddingHorizontal: SPACING.lg,
      paddingTop: SPACING.base,
      paddingBottom: SPACING.xxl,
      gap: SPACING.base,
    },

    card: {
      backgroundColor: colors.card,
      borderRadius: RADIUS.lg,
      padding: SPACING.base,
      ...getCardElevation(theme),
    },
    pressedCard: { opacity: 0.92 },

    cardRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },

    colorDot: { width: 10, height: 10, borderRadius: RADIUS.pill, flexShrink: 0 },

    cardContent: { flex: 1 },
    containerName: { fontSize: 15, fontWeight: '500', color: colors.ink },
    containerDesc: { fontSize: 12, color: colors.ash, marginTop: 2 },

    counts: { alignItems: 'flex-end', gap: 2 },
    completedCount: { fontSize: 12, fontWeight: '500', color: colors.complete },
    totalCount: { fontSize: 12, color: colors.ash },

    deckButton: {
      position: 'absolute',
      bottom: SPACING.xxl,
      right: SPACING.lg,
      backgroundColor: colors.accent,
      paddingHorizontal: SPACING.lg,
      paddingVertical: SPACING.md,
      borderRadius: RADIUS.pill,
      elevation: 6,
    },
    deckButtonLabel: {
      color: colors.onAccent,
      fontSize: 14,
      fontWeight: '600',
    },
  });
}

export default ContainersBaseLayer;
