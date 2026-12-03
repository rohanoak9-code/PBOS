// src/components/CreateTaskModal.tsx
//
// Task creation bottom sheet.
// Opens from the Home screen FAB.
//
// Behaviour:
//   - No containers exist → auto-creates a 'General' container silently on save
//   - Containers exist → shows them as selectable chips (first selected by default)
//   - Title is required; flash note is optional (max 150 chars, locked rule)
//   - Overlay tap or ✕ dismisses without saving

import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { RADIUS, SPACING, TYPE } from '@theme/tokens';
import { useThemeColors } from '@stores/themeStore';
import { useTaskStore } from '@stores/taskStore';
import { useContainerStore } from '@stores/containerStore';
import * as containerRepository from '@repositories/containerRepository';

// ── Constants ─────────────────────────────────────────────────────────────────

const V1_USER_ID = 'user_001';
const FLASH_NOTE_LIMIT = 150;

// ── Props ─────────────────────────────────────────────────────────────────────

interface CreateTaskModalProps {
  visible: boolean;
  onClose: () => void;
  onTaskCreated: () => void;
}

// ============================================================================
// COMPONENT
// ============================================================================

export const CreateTaskModal: React.FC<CreateTaskModalProps> = ({
  visible,
  onClose,
  onTaskCreated,
}) => {
  const colors = useThemeColors();

  const createTask = useTaskStore((s) => s.createTask);
  const containers = useContainerStore((s) => s.containers);
  const loadContainers = useContainerStore((s) => s.loadContainers);

  const [title, setTitle] = useState('');
  const [flashNote, setFlashNote] = useState('');
  const [selectedContainerId, setSelectedContainerId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Reset form and select first container whenever modal opens
  useEffect(() => {
    if (visible) {
      setTitle('');
      setFlashNote('');
      setSelectedContainerId(containers.length > 0 ? containers[0].id : null);
    }
  }, [visible]);

  // If containers load after modal opens, auto-select the first one
  useEffect(() => {
    if (containers.length > 0 && selectedContainerId === null) {
      setSelectedContainerId(containers[0].id);
    }
  }, [containers]);

  const canSave = title.trim().length > 0 && !saving;

  const handleSave = async () => {
    if (!canSave) return;
    setSaving(true);
    try {
      let containerId = selectedContainerId;

      // No containers at all — silently create 'General'
      if (!containerId) {
        const general = await containerRepository.createContainer(V1_USER_ID, 'General');
        await loadContainers(V1_USER_ID);
        containerId = general.id;
      }

      await createTask(V1_USER_ID, containerId, title.trim(), {
        flashNote: flashNote.trim() || undefined,
      });

      onTaskCreated();
      onClose();
    } catch (e) {
      console.error('CreateTaskModal: save failed', e);
    } finally {
      setSaving(false);
    }
  };

  // ============================================================================
  // RENDER
  // ============================================================================

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      {/* Overlay — tap outside to dismiss */}
      <Pressable
        style={styles.overlay}
        onPress={onClose}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.kav}
        >
          {/* Sheet — stop propagation so tapping inside doesn't close */}
          <Pressable
            style={[styles.sheet, { backgroundColor: colors.card }]}
            onPress={() => {}}
          >
            {/* Drag handle */}
            <View style={[styles.handle, { backgroundColor: colors.mist }]} />

            {/* Header */}
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: colors.ink }]}>New Task</Text>
              <Pressable
                onPress={onClose}
                style={styles.closeButton}
                accessibilityLabel="Close"
              >
                <Text style={[styles.closeLabel, { color: colors.ash }]}>✕</Text>
              </Pressable>
            </View>

            {/* Title */}
            <Text style={[styles.fieldLabel, { color: colors.ash }]}>
              What needs to be done?
            </Text>
            <TextInput
              style={[
                styles.titleInput,
                {
                  color: colors.ink,
                  borderColor: colors.mist,
                  backgroundColor: colors.bg,
                },
              ]}
              placeholder="Task title"
              placeholderTextColor={colors.ash}
              value={title}
              onChangeText={setTitle}
              autoFocus
              returnKeyType="done"
              onSubmitEditing={canSave ? handleSave : undefined}
              maxLength={200}
            />

            {/* Container */}
            <Text style={[styles.fieldLabel, { color: colors.ash }]}>Container</Text>

            {containers.length === 0 ? (
              // No containers yet — show 'General' will be auto-created
              <View
                style={[styles.autoChip, { backgroundColor: colors.mist }]}
              >
                <Text style={[styles.autoChipText, { color: colors.ash }]}>
                  General (auto-created)
                </Text>
              </View>
            ) : (
              // Show existing containers as selectable chips
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipRow}
              >
                {containers.map((c) => {
                  const active = c.id === selectedContainerId;
                  return (
                    <Pressable
                      key={c.id}
                      onPress={() => setSelectedContainerId(c.id)}
                      style={[
                        styles.containerChip,
                        {
                          backgroundColor: active ? colors.accent : colors.mist,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.containerChipText,
                          { color: active ? colors.onAccent : colors.ash },
                        ]}
                      >
                        {c.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            )}

            {/* Flash note */}
            <Text style={[styles.fieldLabel, { color: colors.ash }]}>
              Flash Note{' '}
              <Text style={{ opacity: 0.45, fontWeight: '400', textTransform: 'none' }}>
                optional · {FLASH_NOTE_LIMIT - flashNote.length} left
              </Text>
            </Text>
            <TextInput
              style={[
                styles.flashInput,
                {
                  color: colors.ink,
                  borderColor: colors.mist,
                  backgroundColor: colors.bg,
                },
              ]}
              placeholder="Quick reminder for when you start"
              placeholderTextColor={colors.ash}
              value={flashNote}
              onChangeText={setFlashNote}
              maxLength={FLASH_NOTE_LIMIT}
              multiline
              textAlignVertical="top"
            />

            {/* Save */}
            <Pressable
              onPress={handleSave}
              disabled={!canSave}
              style={({ pressed }) => [
                styles.saveButton,
                {
                  backgroundColor: canSave ? colors.complete : colors.mist,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              {saving ? (
                <ActivityIndicator color={colors.onAccent} size="small" />
              ) : (
                <Text
                  style={[
                    styles.saveLabel,
                    { color: canSave ? colors.onAccent : colors.ash },
                  ]}
                >
                  Add Task
                </Text>
              )}
            </Pressable>

          </Pressable>
        </KeyboardAvoidingView>
      </Pressable>
    </Modal>
  );
};

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  kav: {
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: RADIUS.lg,
    borderTopRightRadius: RADIUS.lg,
    padding: SPACING.lg,
    paddingBottom: SPACING.xxl,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: RADIUS.pill,
    alignSelf: 'center',
    marginBottom: SPACING.base,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  closeButton: {
    padding: SPACING.sm,
  },
  closeLabel: {
    fontSize: 16,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.9,
    textTransform: 'uppercase',
    marginBottom: SPACING.sm,
    marginTop: SPACING.base,
  },
  titleInput: {
    fontSize: 16,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  autoChip: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.pill,
    alignSelf: 'flex-start',
  },
  autoChipText: {
    fontSize: 13,
  },
  chipRow: {
    gap: SPACING.sm,
    paddingBottom: SPACING.xs,
  },
  containerChip: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.pill,
  },
  containerChipText: {
    fontSize: 13,
    fontWeight: '500',
  },
  flashInput: {
    fontSize: 14,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    minHeight: 64,
    marginBottom: SPACING.sm,
  },
  saveButton: {
    paddingVertical: SPACING.base,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: SPACING.base,
    minHeight: 48,
  },
  saveLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
});

export default CreateTaskModal;
