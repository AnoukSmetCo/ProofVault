import { Surface, useThemeColor } from 'heroui-native';
import { Text, View } from 'react-native';

import { Icon } from '@/components/icon';
import { Pressable } from '@/components/pressable';
import { fileSizeLabel } from '@/features/receipts/utils/documents';

type PdfCardProps = {
  uri: string;
  name: string;
  onOpen: () => void;
  onShare?: () => void;
  onRemove?: () => void;
};

/** A PDF attached to a receipt: file name, size and its actions. */
export function PdfCard({ uri, name, onOpen, onShare, onRemove }: PdfCardProps) {
  const [danger, foreground, accentFg] = useThemeColor(['danger', 'foreground', 'accent-foreground']);
  const size = fileSizeLabel(uri);

  return (
    <Surface className="gap-3 rounded-2xl border border-border p-4">
      <Pressable onPress={onOpen} accessibilityRole="button" accessibilityLabel={`Open ${name}`}>
        <View className="flex-row items-center gap-3">
          <View className="h-14 w-11 items-center justify-center rounded-md border border-border bg-surface-secondary">
            <Icon sf="doc.text.fill" ion="document-text" size={20} color={danger} />
            <Text className="mt-0.5 font-mono text-[9px] font-bold" style={{ color: danger }}>
              PDF
            </Text>
          </View>
          <View className="flex-1 gap-0.5">
            <Text className="text-base font-semibold text-foreground" numberOfLines={2}>
              {name}
            </Text>
            <Text className="text-xs text-muted">{size ? `PDF document · ${size}` : 'PDF document'}</Text>
          </View>
        </View>
      </Pressable>
      <View className="flex-row gap-2">
        <Pressable onPress={onOpen} accessibilityRole="button" className="flex-1">
          <View className="min-h-11 flex-row items-center justify-center gap-1.5 rounded-xl bg-accent px-3">
            <Icon sf="eye" ion="eye-outline" size={16} color={accentFg} />
            <Text className="text-sm font-bold text-accent-foreground">View PDF</Text>
          </View>
        </Pressable>
        {onShare ? (
          <Pressable onPress={onShare} accessibilityRole="button" className="flex-1">
            <View className="min-h-11 flex-row items-center justify-center gap-1.5 rounded-xl border border-border bg-surface px-3">
              <Icon sf="square.and.arrow.up" ion="share-outline" size={16} color={foreground} />
              <Text className="text-sm font-bold text-foreground">Share PDF</Text>
            </View>
          </Pressable>
        ) : null}
        {onRemove ? (
          <Pressable onPress={onRemove} accessibilityRole="button" className="flex-1">
            <View className="min-h-11 items-center justify-center rounded-xl border border-border bg-surface px-3">
              <Text className="text-sm font-bold text-danger">Remove</Text>
            </View>
          </Pressable>
        ) : null}
      </View>
    </Surface>
  );
}
