import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Platform, Text, View } from 'react-native';

import { Pressable } from '@/components/pressable';
import { formatDate } from '@/features/receipts/utils/dates';

type Props = { value: Date; onChange: (d: Date) => void };

/** Native date picker: compact on iOS, the system dialog on Android. */
export function PurchaseDateField({ value, onChange }: Props) {
  if (Platform.OS === 'ios') {
    return (
      <View className="min-h-11 flex-row items-center justify-between">
        <Text className="text-base text-foreground">Purchase date</Text>
        <DateTimePicker
          value={value}
          mode="date"
          display="compact"
          maximumDate={new Date()}
          onChange={(_, d) => d && onChange(d)}
        />
      </View>
    );
  }
  return (
    <Pressable
      onPress={() => {
        if (Platform.OS !== 'android') return;
        DateTimePickerAndroid.open({
          value,
          mode: 'date',
          maximumDate: new Date(),
          onChange: (_, d) => d && onChange(d),
        });
      }}
      accessibilityRole="button">
      <View className="min-h-11 flex-row items-center justify-between">
        <Text className="text-base text-foreground">Purchase date</Text>
        <Text className="font-mono text-base font-semibold text-foreground">{formatDate(value.toISOString())}</Text>
      </View>
    </Pressable>
  );
}
