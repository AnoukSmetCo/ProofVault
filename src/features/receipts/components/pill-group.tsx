import { Text, View } from 'react-native';

import { Pressable } from '@/components/pressable';
import { cn } from '@/lib/cn';

type PillGroupProps<T extends string | number> = {
  options: readonly { value: T; label: string }[];
  /** null when no pill is selected. */
  value: T | null;
  onChange: (value: T) => void;
};

/** Quick-select pills, one selected. */
export function PillGroup<T extends string | number>({ options, value, onChange }: PillGroupProps<T>) {
  return (
    <View className="flex-row flex-wrap gap-2">
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={String(o.value)}
            onPress={() => onChange(o.value)}
            accessibilityRole="button"
            accessibilityState={{ selected }}>
            <View
              className={cn(
                'min-h-11 justify-center rounded-full border px-4',
                selected ? 'border-accent bg-accent' : 'border-border bg-surface',
              )}>
              <Text className={cn('text-sm font-semibold', selected ? 'text-accent-foreground' : 'text-foreground')}>
                {o.label}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
