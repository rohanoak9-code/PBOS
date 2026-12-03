// src/screens/SettingsScreen.tsx
// Placeholder — deferred from V1. Not mounted in tab bar.
import React from 'react';
import { View, Text, StyleSheet, SafeAreaView } from 'react-native';
import { COLORS } from '@config/constants';

export const SettingsScreen: React.FC = () => (
  <SafeAreaView style={s.safe}>
    <View style={s.c}>
      <Text style={s.t}>SettingsScreen</Text>
    </View>
  </SafeAreaView>
);

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.DARK.PRIMARY_BG },
  c: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  t: { fontSize: 18, color: COLORS.DARK.TEXT_PRIMARY },
});

export default SettingsScreen;
