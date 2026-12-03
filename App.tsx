import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Button, StyleSheet, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { AppNavigator } from '@navigation/AppNavigator';
import { useThemeStore } from '@stores/themeStore';
import { initializeTables } from '@db/migrate';
import { getGoalsForUser } from '@repositories/goalRepository';
import { LOCAL_USER_ID } from '@repositories/onboardingRepository';
import JourneySetupScreen from '@screens/JourneySetupScreen';

function LoadingScreen() {
  return (
    <View style={styles.loading}>
      <ActivityIndicator color="#6366F1" size="small" />
    </View>
  );
}

export default function App() {
  const theme = useThemeStore((s) => s.theme);
  const [screen, setScreen] = useState<'loading' | 'setup' | 'home' | 'error'>('loading');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        await initializeTables();
        const goals = await getGoalsForUser(LOCAL_USER_ID);
        if (active) setScreen(goals.length ? 'home' : 'setup');
      } catch (error) {
        console.error('[PBOS] Could not open local storage', error);
        if (active) setScreen('error');
      }
    }
    init();
    return () => { active = false; };
  }, [attempt]);

  if (screen === 'loading') return <LoadingScreen />;
  if (screen === 'error') {
    return (
      <View style={styles.loading}>
        <Text style={{ color: 'white' }}>Could not open your local data.</Text>
        <Button title="Try again" onPress={() => { setScreen('loading'); setAttempt(value => value + 1); }} />
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />
        {screen === 'setup' ? <JourneySetupScreen onSaved={() => setScreen('home')} /> : <AppNavigator />}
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
