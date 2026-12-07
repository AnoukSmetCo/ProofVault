import { useFocusEffect } from 'expo-router';
import { Surface } from 'heroui-native';
import { useState } from 'react';
import { Alert, Linking, ScrollView, Text, View } from 'react-native';
import { useThemeColor } from 'heroui-native';

import { Icon } from '@/components/icon';

import { Pressable } from '@/components/pressable';
import { Section } from '@/components/section';
import { PillGroup } from '@/features/receipts/components/pill-group';
import { useReceiptsStore } from '@/features/receipts/store/receipts-store';
import { exportBackup } from '@/features/receipts/utils/backup';
import { formatMoney } from '@/features/receipts/utils/dates';
import { ensureNotificationPermission, getNotificationStatus } from '@/features/receipts/utils/notifications';
import { confirmDelete } from '@/lib/confirm';

const RETURN_DEFAULTS = [
  { value: 14, label: '14 days' },
  { value: 30, label: '30 days' },
  { value: 60, label: '60 days' },
] as const;

const WARRANTY_DEFAULTS = [
  { value: 12, label: '1 yr' },
  { value: 24, label: '2 yrs (EU)' },
  { value: 36, label: '3 yrs' },
] as const;

export default function SettingsScreen() {
  const defaultReturnDays = useReceiptsStore((s) => s.defaultReturnDays);
  const defaultWarrantyMonths = useReceiptsStore((s) => s.defaultWarrantyMonths);
  const setDefaults = useReceiptsStore((s) => s.setDefaults);
  const receipts = useReceiptsStore((s) => s.receipts);
  const clearDemo = useReceiptsStore((s) => s.clearDemo);
  const removeReceipt = useReceiptsStore((s) => s.removeReceipt);
  const [exporting, setExporting] = useState(false);
  const accentFg = useThemeColor('accent-foreground');
  const [perm, setPerm] = useState<'granted' | 'denied' | 'undetermined'>('undetermined');

  useFocusEffect(() => {
    void getNotificationStatus().then(setPerm);
  });

  const hasDemo = receipts.some((r) => r.isDemo);
  const activeCount = receipts.filter((r) => r.status === 'ACTIVE').length;
  const totalKept = receipts.filter((r) => r.status === 'ACTIVE').reduce((sum, r) => sum + (r.currency === 'EUR' ? r.totalAmount : 0), 0);

  let reminderText = 'Allow reminders so ProofVault can warn you 2 days before a return closes and 30 days before a warranty ends.';
  if (perm === 'granted') reminderText = 'On. You get a reminder at 10:00, 2 days before a return closes and 30 days before a warranty ends.';
  if (perm === 'denied') reminderText = 'Reminders are off in iOS Settings. Turn them on to hear about deadlines.';

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName="px-5 pt-safe-offset-2 pb-safe-offset-22 gap-6"
      showsVerticalScrollIndicator={false}>
      <Text className="pt-2 text-3xl font-bold tracking-tight text-foreground">Settings</Text>

      <Section title="Reminders">
        <Surface className="gap-3 rounded-2xl border border-border p-4">
          <Text className="text-sm text-foreground">{reminderText}</Text>
          {perm !== 'granted' ? (
            <Pressable
              accessibilityRole="button"
              onPress={async () => {
                if (perm === 'denied') {
                  await Linking.openSettings();
                  return;
                }
                await ensureNotificationPermission();
                setPerm(await getNotificationStatus());
              }}>
              <View className="min-h-11 items-center justify-center rounded-xl bg-accent px-4">
                <Text className="text-sm font-bold text-accent-foreground">{perm === 'denied' ? 'Open Settings' : 'Continue'}</Text>
              </View>
            </Pressable>
          ) : null}
        </Surface>
      </Section>

      <Section title="Default return window">
        <PillGroup options={RETURN_DEFAULTS} value={defaultReturnDays as 14 | 30 | 60} onChange={(v) => setDefaults({ defaultReturnDays: v })} />
      </Section>

      <Section title="Default warranty">
        <PillGroup
          options={WARRANTY_DEFAULTS}
          value={defaultWarrantyMonths as 12 | 24 | 36}
          onChange={(v) => setDefaults({ defaultWarrantyMonths: v })}
        />
      </Section>

      <Section title="Your vault">
        <Surface className="gap-1 rounded-2xl border border-border p-4">
          <Text className="font-mono text-2xl font-bold text-foreground" style={{ fontVariant: ['tabular-nums'] }}>
            {formatMoney(totalKept, 'EUR')}
          </Text>
          <Text className="text-sm text-muted">
            protected across {activeCount} active {activeCount === 1 ? 'purchase' : 'purchases'}, {receipts.length} {receipts.length === 1 ? 'receipt' : 'receipts'} kept in total. Everything stays on this phone.
          </Text>
        </Surface>
        <Pressable
          accessibilityRole="button"
          isDisabled={exporting || receipts.length === 0}
          onPress={async () => {
            setExporting(true);
            try {
              await exportBackup({ receipts, defaultReturnDays, defaultWarrantyMonths });
            } catch {
              Alert.alert("Couldn't export", 'The backup file could not be written. Try again.');
            } finally {
              setExporting(false);
            }
          }}>
          <View className="min-h-12 flex-row items-center justify-center gap-2 rounded-xl bg-accent px-4" style={{ opacity: receipts.length === 0 ? 0.4 : 1 }}>
            <Icon sf="square.and.arrow.up.on.square" ion="download-outline" size={18} color={accentFg} />
            <Text className="text-sm font-bold text-accent-foreground">{exporting ? 'Preparing backup…' : 'Export Backup (JSON)'}</Text>
          </View>
        </Pressable>
        <Text className="px-1 text-xs text-muted">
          A file with every receipt, its dates and notes, and your defaults. Photos and PDFs stay on this phone; share them from each receipt.
        </Text>
        {hasDemo ? (
          <Pressable
            accessibilityRole="button"
            onPress={() =>
              confirmDelete({
                title: 'Clear demo items?',
                message: 'Removes the three sample receipts. Your own receipts stay.',
                confirmLabel: 'Clear',
                onConfirm: () => void clearDemo(),
              })
            }>
            <Text className="px-1 py-3 text-sm font-semibold text-foreground">Clear demo items</Text>
          </Pressable>
        ) : null}
        {receipts.length > 0 ? (
          <Pressable
            accessibilityRole="button"
            onPress={() =>
              confirmDelete({
                title: 'Delete every receipt?',
                message: "All receipts, photos and reminders are removed from this phone. This can't be undone.",
                confirmLabel: 'Delete all',
                onConfirm: () => receipts.forEach((r) => void removeReceipt(r.id)),
              })
            }>
            <Text className="px-1 py-3 text-sm font-semibold text-danger">Delete all receipts</Text>
          </Pressable>
        ) : null}
      </Section>
    </ScrollView>
  );
}
