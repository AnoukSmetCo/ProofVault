import { Directory, File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { Alert, Platform } from 'react-native';

/** Copy a picked photo into the app's documents folder so it outlives the picker cache. */
function keep(uri: string): string {
  if (Platform.OS === 'web') return uri;
  try {
    const dir = new Directory(Paths.document, 'receipts');
    if (!dir.exists) dir.create({ intermediates: true });
    const ext = uri.split('.').pop()?.split('?')[0] || 'jpg';
    const dest = new File(dir, `receipt-${Date.now()}.${ext}`);
    new File(uri).copy(dest);
    return dest.uri;
  } catch {
    return uri;
  }
}

const OPTIONS: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.7, allowsEditing: false };

export async function takeReceiptPhoto(): Promise<string | null> {
  const perm = await ImagePicker.requestCameraPermissionsAsync();
  if (!perm.granted) {
    Alert.alert('Camera is off for ProofVault', 'Turn on camera access in Settings to photograph receipts, or choose one from your library.');
    return null;
  }
  try {
    const res = await ImagePicker.launchCameraAsync(OPTIONS);
    if (res.canceled || !res.assets[0]) return null;
    return keep(res.assets[0].uri);
  } catch {
    Alert.alert('Camera unavailable', 'This device has no camera. Choose a receipt from your library instead.');
    return null;
  }
}

export async function pickReceiptPhoto(): Promise<string | null> {
  const res = await ImagePicker.launchImageLibraryAsync(OPTIONS);
  if (res.canceled || !res.assets[0]) return null;
  return keep(res.assets[0].uri);
}
