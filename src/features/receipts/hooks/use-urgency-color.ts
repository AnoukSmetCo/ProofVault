import { useThemeColor } from 'heroui-native';

import type { Urgency } from '@/features/receipts/utils/dates';

export function useUrgencyColors(): Record<Urgency, string> {
  const [success, warning, danger] = useThemeColor(['success', 'warning', 'danger']);
  return { safe: success, soon: warning, critical: danger };
}
