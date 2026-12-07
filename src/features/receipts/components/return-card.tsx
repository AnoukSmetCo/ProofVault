import { router } from 'expo-router';
import { Surface } from 'heroui-native';
import { Text, View } from 'react-native';

import { Pressable } from '@/components/pressable';
import { BrandLogo } from '@/features/receipts/components/brand-logo';
import { CountdownBar } from '@/features/receipts/components/countdown-bar';
import { useUrgencyColors } from '@/features/receipts/hooks/use-urgency-color';
import type { Receipt } from '@/features/receipts/types/receipt';
import {
  daysUntil,
  formatDaysLeft,
  formatMoney,
  formatShortDate,
  returnProgress,
  returnUrgency,
} from '@/features/receipts/utils/dates';

/** An open return window: merchant, item, money, and how long is left. */
export function ReturnCard({ receipt }: { receipt: Receipt }) {
  const colors = useUrgencyColors();
  const days = daysUntil(receipt.returnDeadline!);
  const urgency = returnUrgency(days);
  const color = colors[urgency];

  return (
    <Pressable
      onPress={() => router.push({ pathname: '/receipt/[id]', params: { id: receipt.id } })}
      accessibilityLabel={`${receipt.merchantName}, ${receipt.itemSummary}, ${formatDaysLeft(days)} left to return`}>
      <Surface className="gap-3 rounded-2xl border border-border p-4">
        <View className="flex-row items-center gap-3">
          <BrandLogo merchant={receipt.merchantName} size={44} />
          <View className="flex-1 gap-0.5">
            <Text className="text-xs font-bold uppercase tracking-widest text-muted" numberOfLines={1}>
              {receipt.merchantName}
            </Text>
            <Text className="text-lg font-semibold text-foreground" numberOfLines={1}>
              {receipt.itemSummary || 'Purchase'}
            </Text>
          </View>
          <View className="items-center rounded-xl px-3 py-1.5" style={{ backgroundColor: `${color}1F` }}>
            <Text className="font-mono text-xl font-bold" style={{ color, fontVariant: ['tabular-nums'] }}>
              {days <= 0 ? 'Today' : `${days}d`}
            </Text>
          </View>
        </View>
        <CountdownBar progress={returnProgress(receipt)} color={color} />
        <View className="flex-row items-center justify-between">
          <Text className="font-mono text-base font-semibold text-foreground" style={{ fontVariant: ['tabular-nums'] }}>
            {formatMoney(receipt.totalAmount, receipt.currency)}
          </Text>
          <Text className="text-sm text-muted">
            {urgency === 'critical' ? 'Return by ' : 'Closes '}
            {formatShortDate(receipt.returnDeadline!)}
          </Text>
        </View>
      </Surface>
    </Pressable>
  );
}
