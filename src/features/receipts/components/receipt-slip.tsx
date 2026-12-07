import { Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import type { Receipt } from '@/features/receipts/types/receipt';
import { formatDate, formatMoney } from '@/features/receipts/utils/dates';

const PAPER = '#FBFBF9';
const INK = '#2A2E35';
const FAINT = '#8A9099';

function Line({ left, right, bold }: { left: string; right?: string; bold?: boolean }) {
  return (
    <View className="flex-row justify-between gap-3">
      <Text className="flex-1 font-mono text-xs" style={{ color: bold ? INK : FAINT, fontWeight: bold ? '700' : '400' }} numberOfLines={1}>
        {left}
      </Text>
      {right ? (
        <Text className="font-mono text-xs" style={{ color: INK, fontWeight: bold ? '700' : '400' }}>
          {right}
        </Text>
      ) : null}
    </View>
  );
}

function Dashes() {
  return <View className="my-1 border-t border-dashed" style={{ borderColor: '#C9CDD3' }} />;
}

/** A drawn thermal-paper slip made from the receipt's own data, shown when there is no photo. */
export function ReceiptSlip({ receipt }: { receipt: Receipt }) {
  const total = formatMoney(receipt.totalAmount, receipt.currency);
  return (
    <View className="items-center">
      <View className="w-64 gap-1.5 px-5 pb-3 pt-6" style={{ backgroundColor: PAPER }}>
        <Text className="text-center font-mono text-base font-bold tracking-widest" style={{ color: INK }}>
          {receipt.merchantName.toUpperCase()}
        </Text>
        <Text className="text-center font-mono text-xs" style={{ color: FAINT }}>
          {formatDate(receipt.purchaseDate)}
        </Text>
        <Dashes />
        <Line left={receipt.itemSummary || 'Item'} right={total} />
        <Line left="VAT incl." />
        <Dashes />
        <Line left="TOTAL" right={total} bold />
        <Line left={`Paid ${receipt.currency}`} />
        <Dashes />
        <Text className="text-center font-mono text-[10px]" style={{ color: FAINT }}>
          {receipt.returnDays > 0 ? `RETURNS WITHIN ${receipt.returnDays} DAYS` : 'NON-RETURNABLE'}
        </Text>
        <Text className="text-center font-mono text-[10px]" style={{ color: FAINT }}>
          No photo attached
        </Text>
      </View>
      <Svg width={256} height={10} viewBox="0 0 256 10">
        <Path
          d={`M0 0 ${Array.from({ length: 16 }, (_, i) => `L${i * 16 + 8} 10 L${(i + 1) * 16} 0`).join(' ')} Z`}
          fill={PAPER}
        />
      </Svg>
    </View>
  );
}
