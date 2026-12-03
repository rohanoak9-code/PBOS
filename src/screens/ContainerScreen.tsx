// src/screens/ContainerScreen.tsx
// Container detail — shows all tasks inside this container with status.
//
// BTS 2 change: this is now opened as a MODAL directly from Home (locked
// decision — tapping a container never switches tabs). It no longer takes
// a navigation route; it takes visible/containerId/onClose props, same
// pattern as CreateTaskModal. The old ContainersStack route is gone along
// with the Containers tab — see AppNavigator notes.

import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator, Modal, Pressable, SafeAreaView,
  ScrollView, StyleSheet, Text, View,
} from 'react-native';
import { RADIUS, SPACING, getCardElevation } from '@theme/tokens';
import type { ColorTokens, ThemeName } from '@theme/tokens';
import { useThemeColors, useThemeStore } from '@stores/themeStore';
import * as containerRepository from '@repositories/containerRepository';
import * as taskRepository from '@repositories/taskRepository';
import type { Container, Task } from '@db/types';

interface ContainerScreenProps {
  visible: boolean;
  containerId: string;
  onClose: () => void;
}

export const ContainerScreen: React.FC<ContainerScreenProps> = ({ visible, containerId, onClose }) => {
  const colors = useThemeColors();
  const theme = useThemeStore((s) => s.theme);
  const styles = useMemo(() => createStyles(colors, theme), [colors, theme]);

  const [container, setContainer] = useState<Container | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!visible || !containerId) return;
    (async () => {
      setLoading(true);
      try {
        const c = await containerRepository.getContainerById(containerId);
        const t = await taskRepository.getTasksForContainer(containerId);
        setContainer(c);
        setTasks(t);
      } catch (e) {
        console.error('ContainerScreen load failed', e);
      } finally {
        setLoading(false);
      }
    })();
  }, [visible, containerId]);

  const active = tasks.filter((t) => t.status === 'active');
  const completed = tasks.filter((t) => t.status === 'completed');

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={() => {}}>
          <SafeAreaView style={styles.safe}>
            <View style={styles.handle} />
            <View style={styles.headerRow}>
              <Text style={styles.title}>{container?.name ?? 'Container'}</Text>
              <Pressable onPress={onClose} style={styles.closeButton} accessibilityLabel="Close">
                <Text style={styles.closeLabel}>✕</Text>
              </Pressable>
            </View>
            {container?.description && <Text style={styles.desc}>{container.description}</Text>}

            {loading ? (
              <View style={styles.center}><ActivityIndicator color={colors.accent} size="small" /></View>
            ) : (
              <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
                {active.length > 0 && (
                  <View style={styles.section}>
                    <Text style={styles.sectionLabel}>ACTIVE</Text>
                    {active.map((t) => (
                      <View key={t.id} style={styles.taskRow}>
                        <Text style={styles.taskTitle}>{t.title}</Text>
                        {t.skipCount > 0 && <Text style={styles.taskMeta}>Skipped {t.skipCount}×</Text>}
                      </View>
                    ))}
                  </View>
                )}

                {completed.length > 0 && (
                  <View style={styles.section}>
                    <Text style={styles.sectionLabel}>COMPLETED</Text>
                    {completed.map((t) => (
                      <View key={t.id} style={styles.taskRow}>
                        <Text style={[styles.taskTitle, styles.taskTitleDone]}>{t.title}</Text>
                      </View>
                    ))}
                  </View>
                )}

                {tasks.length === 0 && <Text style={styles.empty}>No tasks in this container yet</Text>}
              </ScrollView>
            )}
          </SafeAreaView>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

function createStyles(colors: ColorTokens, theme: ThemeName) {
  return StyleSheet.create({
    overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
    sheet: {
      backgroundColor: colors.bg,
      borderTopLeftRadius: RADIUS.lg,
      borderTopRightRadius: RADIUS.lg,
      maxHeight: '85%',
      minHeight: '55%',
    },
    safe: { flex: 1, paddingHorizontal: SPACING.lg },
    handle: { width: 40, height: 4, borderRadius: RADIUS.pill, backgroundColor: colors.mist, alignSelf: 'center', marginTop: SPACING.sm, marginBottom: SPACING.base },
    headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
    closeButton: { padding: SPACING.sm },
    closeLabel: { fontSize: 16, color: colors.ash },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    scroll: { paddingBottom: SPACING.xxl },
    title: { fontSize: 24, fontWeight: '600', color: colors.ink, marginBottom: 4, flex: 1 },
    desc: { fontSize: 13, color: colors.ash, marginBottom: SPACING.lg },
    section: { marginBottom: SPACING.lg },
    sectionLabel: { fontSize: 11, fontWeight: '600', letterSpacing: 1.1, color: colors.ash, marginBottom: SPACING.sm },
    taskRow: {
      backgroundColor: colors.card, borderRadius: RADIUS.md,
      padding: SPACING.md, marginBottom: SPACING.xs,
      ...getCardElevation(theme),
    },
    taskTitle: { fontSize: 14, color: colors.ink },
    taskTitleDone: { opacity: 0.5, textDecorationLine: 'line-through' },
    taskMeta: { fontSize: 11, color: colors.ash, marginTop: 2 },
    empty: { fontSize: 14, color: colors.ash, textAlign: 'center', marginTop: SPACING.xxl },
  });
}

export default ContainerScreen;
