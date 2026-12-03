import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { saveFirstJourney, type JourneyDraft } from '@repositories/onboardingRepository';
import { useThemeColors } from '@stores/themeStore';
import { RADIUS, SPACING, TYPE } from '@theme/tokens';

const fields = [
  { key: 'title', label: 'Journey name', hint: 'CA preparation', limit: 100 },
  { key: 'identity', label: 'Who do you want to become?', hint: 'A chartered accountant', limit: 200 },
  { key: 'firstTask', label: 'First task', hint: 'Revise one tax chapter', limit: 50 },
  { key: 'hours', label: 'Target hours (optional)', hint: 'e.g. 20', limit: 12 },
  { key: 'taskCount', label: 'Target tasks (optional)', hint: 'e.g. 10', limit: 12 },
] as const;

export default function JourneySetupScreen({ onSaved, onCancel }: { onSaved: () => void; onCancel?: () => void }) {
  const colors = useThemeColors();
  const [draft, setDraft] = useState<JourneyDraft>({ title: '', identity: '', firstTask: '', hours: '', taskCount: '' });
  const [message, setMessage] = useState('');

  function save() {
    try {
      saveFirstJourney(draft);
    } catch (error) {
      setMessage(error instanceof Error && /^(Enter )/.test(error.message)
        ? error.message : 'Could not save your journey. Please try again.');
      return;
    }
    onSaved();
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: SPACING.lg, gap: SPACING.lg }}>
          <Text accessibilityRole="header" style={{ ...TYPE.taskTitle, color: colors.ink }}>Start your journey</Text>
          {fields.map(({ key, label, hint, limit }) => (
            <View key={key} style={{ gap: SPACING.sm }}>
              <Text style={{ ...TYPE.goalLine, color: colors.ink }}>{label}</Text>
              <TextInput accessibilityLabel={label} value={draft[key]} maxLength={limit}
                placeholder={hint} placeholderTextColor={colors.ash}
                keyboardType={key === 'hours' ? 'decimal-pad' : key === 'taskCount' ? 'number-pad' : 'default'}
                onChangeText={(value) => { setDraft((current) => ({ ...current, [key]: value })); setMessage(''); }}
                style={{ fontSize: 16, backgroundColor: colors.card, color: colors.ink, padding: SPACING.md, borderRadius: RADIUS.sm }}
              />
            </View>
          ))}
          {message ? <Text accessibilityRole="alert" style={{ color: colors.warn }}>{message}</Text> : null}
          <Pressable accessibilityRole="button" onPress={save}
            style={{ backgroundColor: colors.accent, borderRadius: RADIUS.md, padding: SPACING.base, alignItems: 'center' }}>
            <Text style={{ ...TYPE.actionLabel, color: colors.onAccent }}>Create journey</Text>
          </Pressable>
          {onCancel && <Text accessibilityRole="button" onPress={onCancel} style={{ color: colors.ash, textAlign: 'center' }}>Cancel</Text>}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
