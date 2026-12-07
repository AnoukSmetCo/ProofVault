import { useThemeColor } from 'heroui-native';
import { Modal, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';

import { Icon } from '@/components/icon';
import { Pressable } from '@/components/pressable';

type PdfViewerProps = {
  uri: string | null;
  name: string;
  onClose: () => void;
  onShare: () => void;
};

/** Full-screen PDF reader (iOS renders PDFs in WebKit). */
export function PdfViewer({ uri, name, onClose, onShare }: PdfViewerProps) {
  const foreground = useThemeColor('foreground');
  const folder = uri ? uri.slice(0, uri.lastIndexOf('/') + 1) : undefined;
  return (
    <Modal visible={!!uri} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View className="flex-1 bg-background">
        <View className="flex-row items-center justify-between gap-3 border-b border-border px-3 pb-2 pt-3">
          <Pressable onPress={onClose} accessibilityRole="button">
            <Text className="min-w-16 px-2 py-2 text-base font-semibold text-foreground">Done</Text>
          </Pressable>
          <Text className="flex-1 text-center text-base font-semibold text-foreground" numberOfLines={1}>
            {name}
          </Text>
          <Pressable onPress={onShare} accessibilityRole="button" accessibilityLabel="Share PDF">
            <View className="min-w-16 items-end px-2 py-2">
              <Icon sf="square.and.arrow.up" ion="share-outline" size={20} color={foreground} />
            </View>
          </Pressable>
        </View>
        {uri ? (
          <WebView
            source={{ uri }}
            originWhitelist={['*']}
            allowingReadAccessToURL={folder}
            allowFileAccess
            style={{ flex: 1 }}
          />
        ) : null}
      </View>
    </Modal>
  );
}
