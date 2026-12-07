import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Alert, Platform } from 'react-native';

export interface PickedPdf {
  uri: string;
  name: string;
}

/** Pick a PDF receipt and copy it into the app's documents folder so it outlives the picker cache. */
export async function pickReceiptPdf(): Promise<PickedPdf | null> {
  const res = await DocumentPicker.getDocumentAsync({ type: 'application/pdf', copyToCacheDirectory: true, multiple: false });
  if (res.canceled || !res.assets[0]) return null;
  const asset = res.assets[0];
  const name = asset.name || 'Receipt.pdf';
  if (Platform.OS === 'web') return { uri: asset.uri, name };
  try {
    const dir = new Directory(Paths.document, 'receipts');
    if (!dir.exists) dir.create({ intermediates: true });
    const dest = new File(dir, `receipt-${Date.now()}.pdf`);
    new File(asset.uri).copy(dest);
    return { uri: dest.uri, name };
  } catch {
    return { uri: asset.uri, name };
  }
}

export function fileSizeLabel(uri: string): string | null {
  try {
    const f = new File(uri);
    if (!f.exists || !f.size) return null;
    if (f.size < 1024 * 1024) return `${Math.max(1, Math.round(f.size / 1024))} KB`;
    return `${(f.size / (1024 * 1024)).toFixed(1)} MB`;
  } catch {
    return null;
  }
}

export async function shareFile(uri: string, opts: { mimeType: string; UTI: string; dialogTitle: string }) {
  if (!(await Sharing.isAvailableAsync())) {
    Alert.alert('Sharing unavailable', "This device can't share files.");
    return;
  }
  await Sharing.shareAsync(uri, opts);
}

export function sharePdf(uri: string, name: string) {
  return shareFile(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: name });
}
