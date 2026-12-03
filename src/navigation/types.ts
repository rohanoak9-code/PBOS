// src/navigation/types.ts
// PBOS Navigation Type Definitions
//
// BTS 2 structure (updated — Home/Containers layout merge):
//   4 tabs: Home | Goals | Calendar | Analytics | Profile
//   (Calendar and Analytics are placeholder stubs — see their screen files.
//   They are NOT part of locked V1 scope; added per explicit decision to
//   keep the tab bar complete while deferring the full build.)
//
// The Containers tab and its stack are REMOVED (BTS 2). Containers is now
// embedded as Home's base layer (ContainersBaseLayer) and container detail
// opens as a modal (ContainerScreen) directly from Home — neither is a
// routed screen anymore, so there is no ContainersStackParamList.

import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';

// ============================================================================
// SHARED — TaskScreen is reused across Home/Goals stacks.
// Single param shape so the component can be typed once.
// ============================================================================

export interface TaskScreenParams {
  taskId: string;
  containerId: string;
}

// ============================================================================
// ROOT TAB (BTS 2 — 5 tabs, 2 of which are stubs)
// ============================================================================

export type RootTabParamList = {
  Home: undefined;
  Goals: undefined;
  Calendar: undefined;
  Analytics: undefined;
  Profile: undefined;
};

export type RootTabScreenProps<T extends keyof RootTabParamList> = BottomTabScreenProps<
  RootTabParamList,
  T
>;

// ============================================================================
// HOME STACK
// ============================================================================

export type HomeStackParamList = {
  HomeScreen: undefined;
  TaskScreen: TaskScreenParams;
};

export type HomeStackScreenProps<T extends keyof HomeStackParamList> = CompositeScreenProps<
  NativeStackScreenProps<HomeStackParamList, T>,
  RootTabScreenProps<'Home'>
>;

// ============================================================================
// GOALS STACK
// ============================================================================

export type GoalsStackParamList = {
  GoalScreen: { goalId?: string } | undefined;
  TaskScreen: TaskScreenParams;
};

export type GoalsStackScreenProps<T extends keyof GoalsStackParamList> = CompositeScreenProps<
  NativeStackScreenProps<GoalsStackParamList, T>,
  RootTabScreenProps<'Goals'>
>;

// ============================================================================
// CALENDAR STACK (stub)
// ============================================================================

export type CalendarStackParamList = {
  CalendarScreen: undefined;
};

export type CalendarStackScreenProps<T extends keyof CalendarStackParamList> = CompositeScreenProps<
  NativeStackScreenProps<CalendarStackParamList, T>,
  RootTabScreenProps<'Calendar'>
>;

// ============================================================================
// ANALYTICS STACK (stub)
// ============================================================================

export type AnalyticsStackParamList = {
  AnalyticsScreen: undefined;
};

export type AnalyticsStackScreenProps<T extends keyof AnalyticsStackParamList> = CompositeScreenProps<
  NativeStackScreenProps<AnalyticsStackParamList, T>,
  RootTabScreenProps<'Analytics'>
>;

// ============================================================================
// PROFILE STACK
// ============================================================================

export type ProfileStackParamList = {
  ProfileScreen: undefined;
};

export type ProfileStackScreenProps<T extends keyof ProfileStackParamList> =
  CompositeScreenProps<
    NativeStackScreenProps<ProfileStackParamList, T>,
    RootTabScreenProps<'Profile'>
  >;
