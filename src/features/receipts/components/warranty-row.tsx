import { router } from 'expo-router';
import { useThemeColor } from 'heroui-native';
import { Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { Pressable } from '@/components/pressable';
import { BrandLogo } from '@/features/receipts/components/brand-logo';
import type { Receipt } from '@/features/receipts/types/receipt';
import {
  daysUntil,
  formatDate,
  formatMoney,
  formatWarrantyLeft,
  warrantyProgress,
} from '@/features/receipts/utils/dates';

function TimeRing({ remaining, color, track }: { remaining: number; color: string; track: string }) {
  const r = 6.5;
  const c = 2 * Math.PI * r;
  return (
    <Svg width={18} height={18} viewBox="0 0 18 18">
      <Circle cx={9} cy={9} r={r} stroke={track} strokeWidth={2.5} fill="none" />
      <Circle
        cx={9}
        cy={9}
        r={r}
        stroke={color}
        strokeWidth={2.5}
        fill="none"
        strokeLinecap="round"
        strokeDasharray={`${c * Math.max(0.02, remaining)} ${c}`}
        transform="rotate(-90 9 9)"
      />
    </Svg>
  );
}

type WarrantyRowProps = { receipt: Receipt; muted?: boolean };

/** A ledger row: the ring is the warranty time still left. */
export function WarrantyRow({ receipt, muted }: WarrantyRowProps) {
  const [success, warning, border, mutedColor] = useThemeColor(['success', 'warning', 'border', 'muted']);
  const exp = receipt.warrantyExpiration;
  const remaining = exp ? 1 - warrantyProgress(receipt) : 0;
  const soon = exp ? daysUntil(exp) <= 60 : false;
  const ringColor = muted ? mutedColor : soon ? warning : success;

  let right = 'No warranty';
  if (receipt.status === 'RETURNED') right = 'Returned';
  else if (receipt.status === 'ARCHIVED') right = 'Archived';
  else if (exp) right = formatWarrantyLeft(exp);

  return (
    <Pressable
      onPress={() => router.push({ pathname: '/receipt/[id]', params: { id: receipt.id } })}
      accessibilityLabel={`${receipt.merchantName}, ${receipt.itemSummary}, ${right}`}>
      <View className="min-h-16 flex-row items-center gap-3 py-3">
        <View className="h-11 w-11">
          <BrandLogo merchant={receipt.merchantName} size={44} />
          {exp ? (
            <View className="absolute -bottom-1 -right-1 rounded-full bg-surface p-0.5">
              <TimeRing remaining={remaining} color={ringColor} track={border} />
            </View>
          ) : null}
        </View>
        <View className="flex-1 gap-0.5">
          <Text className="text-base font-semibold text-foreground" numberOfLines={1}>
            {receipt.itemSummary || receipt.merchantName}
          </Text>
          <Text className="text-sm text-muted" numberOfLines={1}>
            {receipt.merchantName}
            {exp && receipt.status === 'ACTIVE' ? ` · until ${formatDate(exp)}` : ` · ${formatMoney(receipt.totalAmount, receipt.currency)}`}
          </Text>
        </View>
        <Text
          className="font-mono text-sm font-semibold text-foreground"
          style={[{ fontVariant: ['tabular-nums'] }, muted || soon ? { color: muted ? mutedColor : warning } : null]}>
          {right}
        </Text>
      </View>
    </Pressable>
  );
}
