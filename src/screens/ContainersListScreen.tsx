// src/screens/ContainersListScreen.tsx
// Containers Screen — Organization Layer
// Shows all containers with task counts (active / completed).

import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  Pressable,
  View,
} from 'react-native';
import type { ContainersStackScreenProps } from '@navigation/types';
import { RADIUS, SPACING, TYPE, getCardElevation } from '@theme/tokens';
import type { ColorTokens, ThemeName } from '@theme/tokens';
import { useThemeColors, useThemeStore } from '@stores/themeStore';
import * as containerRepository from '@repositories/containerRepository';
import * as taskRepository from '@repositories/taskRepository';
import type { Container } from '@db/types';

const V1_USER_ID = 'user_001';

interface ContainerWithCounts extends Container {
  activeCount: number;
  completedCount: number;
  totalCount: number;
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
    style={({ pressed }) => [styles.card, pressed && styles.pressedCard]}
  >
    <View style={styles.cardRow}>
      {/* Color indicator */}
      <View
        style={[
          styles.colorDot,
          { backgroundColor: container.color ?? colors.accent },
        ]}
      />

      {/* Name + description */}
      <View style={styles.cardContent}>
        <Text style={styles.containerName}>{container.name}</Text>
        {container.description ? (
          <Text style={styles.containerDesc} numberOfLines={1}>
            {container.description}
          </Text>
        ) : null}
      </View>

      {/* Counts */}
      <View style={styles.counts}>
        {container.completedCount > 0 && (
          <Text style={styles.completedCount}>
            {container.completedCount} done
          </Text>
        )}
        <Text style={styles.totalCount}>
          {container.activeCount} active
        </Text>
      </View>
    </View>
  </Pressable>
);

// ============================================================================
// CONTAINERS LIST SCREEN
// ============================================================================

export const ContainersListScreen: React.FC<
  ContainersStackScreenProps<'ContainersListScreen'>
> = ({ navigation }) => {
  const colors = useThemeColors();
  const theme = useThemeStore((s) => s.theme);
  const styles = useMemo(() => createStyles(colors, theme), [colors, theme]);

  const [containersWithCounts, setContainersWithCounts] = useState<
    ContainerWithCounts[]
  >([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadContainers();
  }, []);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', loadContainers);
    return unsubscribe;
  }, [navigation]);

  async function loadContainers() {
    setLoading(true);
    try {
      const allContainers = await containerRepository.getContainersForUser(V1_USER_ID);
      const withCounts = await Promise.all(
        allContainers.map(async (c) => {
          const tasks = await taskRepository.getTasksForContainer(c.id);
          const activeCount = tasks.filter((t) => t.status === 'active').length;
          const completedCount = tasks.filter((t) => t.status === 'completed').length;
          return {
            ...c,
            activeCount,
            completedCount,
            totalCount: tasks.length,
          };
        })
      );
      setContainersWithCounts(withCounts);
    } catch (e) {
      console.error('ContainersListScreen: load failed', e);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.center}>
          <ActivityIndicator color={colors.accent} size="small" />
        </View>
      </SafeAreaView>
    );
  }

  if (containersWithCounts.length === 0) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.center}>
          <Text style={styles.emptyText}>No containers yet</Text>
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
        {containersWithCounts.map((c) => (
          <ContainerCard
            key={c.id}
            container={c}
            onPress={() =>
              navigation.navigate('ContainerScreen', { containerId: c.id })
            }
            colors={colors}
            theme={theme}
            styles={styles}
          />
        ))}
      </ScrollView>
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

    scroll: { flex: 1 },
    scrollContent: {
      paddingHorizontal: SPACING.lg,
      paddingTop: SPACING.base,
      paddingBottom: SPACING.xxl,
      gap: SPACING.sm,
    },

    card: {
      backgroundColor: colors.card,
      borderRadius: RADIUS.lg,
      padding: SPACING.base,
      ...getCardElevation(theme),
    },
    pressedCard: { opacity: 0.92 },

    cardRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.md,
    },

    colorDot: {
      width: 10,
      height: 10,
      borderRadius: RADIUS.pill,
      flexShrink: 0,
    },

    cardContent: {
      flex: 1,
    },
    containerName: {
      fontSize: 15,
      fontWeight: '500',
      color: colors.ink,
    },
    containerDesc: {
      fontSize: 12,
      color: colors.ash,
      marginTop: 2,
    },

    counts: {
      alignItems: 'flex-end',
      gap: 2,
    },
    completedCount: {
      fontSize: 12,
      fontWeight: '500',
      color: colors.complete,
    },
    totalCount: {
      fontSize: 12,
      color: colors.ash,
    },
  });
}

export default ContainersListScreen;
