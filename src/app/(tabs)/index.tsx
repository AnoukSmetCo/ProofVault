import { router, useFocusEffect } from 'expo-router';
import { Surface, useThemeColor } from 'heroui-native';
import { useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { Icon } from '@/components/icon';
import { Pressable } from '@/components/pressable';
import { Section } from '@/components/section';
import { Segmented } from '@/components/segmented';
import { ReturnCard } from '@/features/receipts/components/return-card';
import { WarrantyRow } from '@/features/receipts/components/warranty-row';
import { useReceiptsStore } from '@/features/receipts/store/receipts-store';
import type { Receipt } from '@/features/receipts/types/receipt';
import { isReturnOpen } from '@/features/receipts/utils/dates';
import { confirmDelete } from '@/lib/confirm';
import { enterStaggered, fadeIn, fadeOut, reflow } from '@/lib/motion';

type Filter = 'active' | 'closed';

function matches(r: Receipt, q: string): boolean {
  if (!q) return true;
  const needle = q.trim().toLowerCase();
  return `${r.merchantName} ${r.itemSummary} ${r.notes ?? ''}`.toLowerCase().includes(needle);
}

function openAdd() {
  router.push('/receipt/edit');
}

export default function CountdownScreen() {
  const receipts = useReceiptsStore((s) => s.receipts);
  const clearDemo = useReceiptsStore((s) => s.clearDemo);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('active');
  const [revealed, setRevealed] = useState(false);
  const [muted, accentFg, foreground] = useThemeColor(['muted', 'accent-foreground', 'foreground']);

  useFocusEffect(() => {
    setRevealed(true);
  });

  const visible = receipts.filter((r) => matches(r, query));
  const active = visible.filter((r) => r.status === 'ACTIVE');
  const returns = active
    .filter((r) => isReturnOpen(r))
    .sort((a, b) => new Date(a.returnDeadline!).getTime() - new Date(b.returnDeadline!).getTime());
  const warranties = active
    .filter((r) => r.warrantyExpiration && new Date(r.warrantyExpiration).getTime() > Date.now())
    .sort((a, b) => new Date(a.warrantyExpiration!).getTime() - new Date(b.warrantyExpiration!).getTime());
  const closed = visible
    .filter((r) => r.status !== 'ACTIVE')
    .sort((a, b) => new Date(b.purchaseDate).getTime() - new Date(a.purchaseDate).getTime());
  const hasDemo = receipts.some((r) => r.isDemo);
  const nothingSaved = receipts.length === 0;

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName="px-5 pt-safe-offset-2 pb-safe-offset-22 gap-6"
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}>
      <View className="gap-4">
        <View className="flex-row items-center justify-between pt-2">
          <Text className="text-3xl font-bold tracking-tight text-foreground">ProofVault</Text>
          <Pressable onPress={openAdd} accessibilityRole="button" accessibilityLabel="Add receipt">
            <View className="h-11 w-11 items-center justify-center rounded-full bg-accent">
              <Icon sf="plus" ion="add" size={20} color={accentFg} />
            </View>
          </Pressable>
        </View>
        <View className="min-h-11 flex-row items-center gap-2 rounded-xl border border-border bg-surface px-3">
          <Icon sf="magnifyingglass" ion="search" size={16} color={muted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search merchant or item"
            placeholderTextColorClassName="accent-muted"
            className="flex-1 py-3 text-base leading-none text-foreground"
            returnKeyType="search"
            clearButtonMode="while-editing"
            autoCorrect={false}
          />
        </View>
        <Segmented
          values={['active', 'closed'] as const}
          labels={['Active', 'Returned / Archived']}
          value={filter}
          onChange={setFilter}
        />
      </View>

      {nothingSaved ? (
        <Surface className="items-center gap-4 rounded-2xl border border-border px-6 py-10">
          <Icon sf="doc.text.viewfinder" ion="scan-outline" size={44} color={foreground} />
          <View className="gap-1">
            <Text className="text-center text-lg font-semibold text-foreground">Your vault is empty</Text>
            <Text className="text-center text-sm text-muted">
              Photograph a receipt and ProofVault keeps count of its return window and warranty.
            </Text>
          </View>
          <Pressable onPress={openAdd} accessibilityRole="button">
            <View className="min-h-12 flex-row items-center gap-2 rounded-full bg-accent px-6">
              <Icon sf="camera.fill" ion="camera" size={18} color={accentFg} />
              <Text className="text-base font-semibold text-accent-foreground">Scan a receipt</Text>
            </View>
          </Pressable>
        </Surface>
      ) : null}

      {!nothingSaved && filter === 'active' ? (
        <>
          <Section title="Return windows closing soon">
            {returns.length === 0 ? (
              <Text className="px-1 text-sm text-muted">
                {query ? 'No open returns match your search.' : 'No open return windows right now.'}
              </Text>
            ) : null}
            {revealed
              ? returns.map((r, i) => (
                  <Animated.View key={r.id} entering={enterStaggered(i)} exiting={fadeOut} layout={reflow}>
                    <ReturnCard receipt={r} />
                  </Animated.View>
                ))
              : null}
          </Section>

          <Section title="Active warranties">
            {warranties.length === 0 ? (
              <Text className="px-1 text-sm text-muted">{query ? 'No warranties match your search.' : 'No active warranties yet.'}</Text>
            ) : (
              <Surface className="rounded-2xl border border-border px-4">
                {warranties.map((r, i) => (
                  <Animated.View key={r.id} entering={fadeIn} layout={reflow}>
                    {i > 0 ? <View className="h-px bg-border" /> : null}
                    <WarrantyRow receipt={r} />
                  </Animated.View>
                ))}
              </Surface>
            )}
          </Section>
        </>
      ) : null}

      {!nothingSaved && filter === 'closed' ? (
        <Section title="Returned and archived">
          {closed.length === 0 ? (
            <Text className="px-1 text-sm text-muted">
              Items you mark as returned or archive from a receipt land here, with their proof kept.
            </Text>
          ) : (
            <Surface className="rounded-2xl border border-border px-4">
              {closed.map((r, i) => (
                <Animated.View key={r.id} entering={fadeIn} layout={reflow}>
                  {i > 0 ? <View className="h-px bg-border" /> : null}
                  <WarrantyRow receipt={r} muted />
                </Animated.View>
              ))}
            </Surface>
          )}
        </Section>
      ) : null}

      {hasDemo ? (
        <Pressable
          onPress={() =>
            confirmDelete({
              title: 'Clear demo items?',
              message: 'Removes the three sample receipts. Your own receipts stay.',
              confirmLabel: 'Clear',
              onConfirm: () => void clearDemo(),
            })
          }
          accessibilityRole="button"
          className="self-center">
          <Text className="py-3 text-sm text-muted underline">Clear demo items</Text>
        </Pressable>
      ) : null}
    </ScrollView>
  );
}
