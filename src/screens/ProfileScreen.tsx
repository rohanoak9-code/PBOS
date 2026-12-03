// src/screens/ProfileScreen.tsx
// Profile tab root — Account / Overview / Timeline / Settings
// Placeholder for V1.

import React, { useMemo } from 'react';
import { View, Text, StyleSheet, SafeAreaView } from 'react-native';
import type { ProfileStackScreenProps } from '@navigation/types';
import { useThemeColors } from '@stores/themeStore';
import { SPACING, TYPE } from '@theme/tokens';

export const ProfileScreen: React.FC<ProfileStackScreenProps<'ProfileScreen'>> = () => {
  const colors = useThemeColors();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        safeArea: { flex: 1, backgroundColor: colors.bg },
        container: { flex: 1, justifyContent: 'center', alignItems: 'center' },
        title: { ...TYPE.taskTitle, fontSize: 22, color: colors.ink, marginBottom: SPACING.sm },
        subtitle: { fontSize: 14, color: colors.ash },
      }),
    [colors]
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <Text style={styles.title}>Profile</Text>
        <Text style={styles.subtitle}>Account · Overview · Timeline · Settings</Text>
      </View>
    </SafeAreaView>
  );
};

export default ProfileScreen;
