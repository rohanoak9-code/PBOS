// App.tsx
// Root entry point.
//
// On every launch:
//   1. await initializeTables() — CREATE TABLE IF NOT EXISTS for all 8 tables
//   2. await seedCASampleData() — insert CA study data if first launch
//   3. Render the app
//
// Console logs confirm each step ran. Check Expo terminal output to debug.

import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { AppNavigator } from '@navigation/AppNavigator';
import { useThemeStore } from '@stores/themeStore';
import { initializeTables } from '@db/migrate';
import { seedCASampleData } from '@db/seed';

function LoadingScreen() {
  return (
    <View style={styles.loading}>
      <ActivityIndicator color="#6366F1" size="small" />
    </View>
  );
}

export default function App() {
  const theme = useThemeStore((s) => s.theme);
  const [dbReady, setDbReady] = useState(false);

  useEffect(() => {
    async function init() {
      try {
        console.log('[PBOS] Starting DB init...');
        await initializeTables();
        console.log('[PBOS] Tables ready. Running seed...');
        await seedCASampleData();
        console.log('[PBOS] Seed complete. Rendering app.');
      } catch (e) {
        // Log the error but don't block the app from rendering.
        // If tables failed, tasks won't load but the app won't crash.
        console.error('[PBOS] DB init error:', e);
      } finally {
        setDbReady(true);
      }
    }
    init();
  }, []);

  if (!dbReady) {
    return <LoadingScreen />;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />
        <AppNavigator />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    backgroundColor: '#0F172A',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
