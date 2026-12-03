// src/screens/AnalyticsScreen.tsx
// Analytics — STUB (BTS 2)
//
// Placeholder only, per decision: added to nav so the tab bar is complete,
// full build deferred. This is NOT part of locked V1 scope (Home, Goals,
// Containers, Profile) — see PBOS_CONSTITUTION. Revisit when V1 scope is
// formally revised.

import React, { useMemo } from 'react';
import { SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { SPACING } from '@theme/tokens';
import type { ColorTokens } from '@theme/tokens';
import { useThemeColors } from '@stores/themeStore';

export const AnalyticsScreen: React.FC = () => {
  const colors = useThemeColors();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.center}>
        <Text style={styles.title}>Analytics</Text>
        <Text style={styles.subtitle}>Coming soon</Text>
      </View>
    </SafeAreaView>
  );
};

function createStyles(colors: ColorTokens) {
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.bg },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: SPACING.xxl },
    title: { fontSize: 22, fontWeight: '600', color: colors.ink, marginBottom: SPACING.sm },
    subtitle: { fontSize: 14, color: colors.ash },
  });
}

export default AnalyticsScreen;
