// src/navigation/AppNavigator.tsx
// PBOS Root Navigation — BTS 2 (Home/Containers layout merge)
//
// Structure (updated 2026-07-02):
//   Home | Goals | Calendar | Analytics | Profile
//
// The Containers tab is REMOVED. Containers is now embedded as Home's base
// layer (ContainersBaseLayer, rendered inside HomeScreen) with container
// detail opening as a modal (ContainerScreen) directly from Home — neither
// is a routed screen anymore. ContainersListScreen.tsx is superseded by
// ContainersBaseLayer.tsx and should be deleted from the project.
//
// Calendar and Analytics are placeholder stub tabs — nav entries only, full
// screens deferred. NOT part of locked V1 scope (Home, Goals, Containers,
// Profile per PBOS_CONSTITUTION); added here per explicit decision to keep
// the tab bar complete. Museum/Settings remain fully deferred (no stub yet).
//
// Colors come entirely from useThemeColors() — no import of legacy COLORS
// constant. The old COLORS constant (#5E8BFF accent) was what caused the
// wrong-blue header bar visible in the first device screenshot.

import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

// Screens
import HomeScreen from '@screens/HomeScreen';
import TaskScreen from '@screens/TaskScreen';
import GoalScreen from '@screens/GoalScreen';
import CalendarScreen from '@screens/CalendarScreen';
import AnalyticsScreen from '@screens/AnalyticsScreen';
import ProfileScreen from '@screens/ProfileScreen';

// Theme
import { useThemeColors } from '@stores/themeStore';

// Types
import type {
  RootTabParamList,
  HomeStackParamList,
  GoalsStackParamList,
  CalendarStackParamList,
  AnalyticsStackParamList,
  ProfileStackParamList,
} from './types';

// ============================================================================
// STACK NAVIGATORS
// ============================================================================

const HomeStack = createNativeStackNavigator<HomeStackParamList>();
const GoalsStack = createNativeStackNavigator<GoalsStackParamList>();
const CalendarStack = createNativeStackNavigator<CalendarStackParamList>();
const AnalyticsStack = createNativeStackNavigator<AnalyticsStackParamList>();
const ProfileStack = createNativeStackNavigator<ProfileStackParamList>();
const Tab = createBottomTabNavigator<RootTabParamList>();

// ============================================================================
// SHARED SCREEN OPTIONS
// ============================================================================

function useStackScreenOptions() {
  const colors = useThemeColors();
  return {
    headerStyle: { backgroundColor: colors.bg },
    headerTintColor: colors.accent,
    headerTitleStyle: { fontWeight: '600' as const, color: colors.ink },
    headerShadowVisible: false,
  };
}

// ============================================================================
// HOME STACK
// Containers is now rendered INSIDE HomeScreen (base layer) — no separate
// route needed. ContainerScreen is a modal invoked from within HomeScreen,
// not a stack entry.
// ============================================================================

function HomeStackNavigator() {
  const options = useStackScreenOptions();
  return (
    <HomeStack.Navigator screenOptions={options}>
      <HomeStack.Screen
        name="HomeScreen"
        component={HomeScreen}
        options={{ headerShown: false }}  // HomeScreen manages its own header area
      />
      <HomeStack.Screen
        name="TaskScreen"
        component={TaskScreen}
        options={{ title: 'Task' }}
      />
    </HomeStack.Navigator>
  );
}

// ============================================================================
// GOALS STACK
// ============================================================================

function GoalsStackNavigator() {
  const options = useStackScreenOptions();
  return (
    <GoalsStack.Navigator screenOptions={options}>
      <GoalsStack.Screen
        name="GoalScreen"
        component={GoalScreen}
        options={{ title: 'Goals' }}
      />
      <GoalsStack.Screen
        name="TaskScreen"
        component={TaskScreen}
        options={{ title: 'Task' }}
      />
    </GoalsStack.Navigator>
  );
}

// ============================================================================
// CALENDAR STACK (stub)
// ============================================================================

function CalendarStackNavigator() {
  const options = useStackScreenOptions();
  return (
    <CalendarStack.Navigator screenOptions={options}>
      <CalendarStack.Screen
        name="CalendarScreen"
        component={CalendarScreen}
        options={{ title: 'Calendar' }}
      />
    </CalendarStack.Navigator>
  );
}

// ============================================================================
// ANALYTICS STACK (stub)
// ============================================================================

function AnalyticsStackNavigator() {
  const options = useStackScreenOptions();
  return (
    <AnalyticsStack.Navigator screenOptions={options}>
      <AnalyticsStack.Screen
        name="AnalyticsScreen"
        component={AnalyticsScreen}
        options={{ title: 'Analytics' }}
      />
    </AnalyticsStack.Navigator>
  );
}

// ============================================================================
// PROFILE STACK
// ============================================================================

function ProfileStackNavigator() {
  const options = useStackScreenOptions();
  return (
    <ProfileStack.Navigator screenOptions={options}>
      <ProfileStack.Screen
        name="ProfileScreen"
        component={ProfileScreen}
        options={{ title: 'Profile' }}
      />
    </ProfileStack.Navigator>
  );
}

// ============================================================================
// ROOT TAB NAVIGATOR
// ============================================================================

function RootTabNavigator() {
  const colors = useThemeColors();
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.bg,
          borderTopColor: colors.mist,
          borderTopWidth: 1,
        },
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.ash,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '500',
        },
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeStackNavigator}
        options={{ tabBarLabel: 'Home', tabBarIcon: () => null }}
      />
      <Tab.Screen
        name="Goals"
        component={GoalsStackNavigator}
        options={{ tabBarLabel: 'Goals', tabBarIcon: () => null }}
      />
      <Tab.Screen
        name="Calendar"
        component={CalendarStackNavigator}
        options={{ tabBarLabel: 'Calendar', tabBarIcon: () => null }}
      />
      <Tab.Screen
        name="Analytics"
        component={AnalyticsStackNavigator}
        options={{ tabBarLabel: 'Analytics', tabBarIcon: () => null }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileStackNavigator}
        options={{ tabBarLabel: 'Profile', tabBarIcon: () => null }}
      />
    </Tab.Navigator>
  );
}

// ============================================================================
// APP NAVIGATOR (Root)
// ============================================================================

export function AppNavigator() {
  return (
    <NavigationContainer>
      <RootTabNavigator />
    </NavigationContainer>
  );
}
