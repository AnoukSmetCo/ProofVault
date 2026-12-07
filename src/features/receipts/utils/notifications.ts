import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import type { Receipt } from '@/features/receipts/types/receipt';
import { addDays, formatMoney } from '@/features/receipts/utils/dates';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

let channelReady = false;

/** Asks once; returns false (quietly) when the person declined. */
export async function ensureNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    if (Platform.OS === 'android' && !channelReady) {
      await Notifications.setNotificationChannelAsync('deadlines', {
        name: 'Return and warranty deadlines',
        importance: Notifications.AndroidImportance.HIGH,
      });
      channelReady = true;
    }
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    if (!current.canAskAgain) return false;
    const asked = await Notifications.requestPermissionsAsync();
    return asked.granted;
  } catch {
    return false;
  }
}

export async function getNotificationStatus(): Promise<'granted' | 'denied' | 'undetermined'> {
  if (Platform.OS === 'web') return 'denied';
  try {
    const p = await Notifications.getPermissionsAsync();
    if (p.granted) return 'granted';
    return p.canAskAgain ? 'undetermined' : 'denied';
  } catch {
    return 'denied';
  }
}

export async function cancelReminder(id?: string | null): Promise<void> {
  if (!id || Platform.OS === 'web') return;
  try {
    await Notifications.cancelScheduledNotificationAsync(id);
  } catch {
    // Already fired or gone.
  }
}

async function scheduleAt(date: Date, title: string, body: string, receiptId: string): Promise<string | null> {
  if (date.getTime() <= Date.now()) return null;
  try {
    return await Notifications.scheduleNotificationAsync({
      content: { title, body, data: { receiptId } },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date,
        channelId: 'deadlines',
      },
    });
  } catch {
    return null;
  }
}

/** 48 hours before the return window closes, at 10:00 local time. */
export function returnReminderDate(deadline: string): Date {
  const d = addDays(new Date(deadline), -2);
  d.setHours(10, 0, 0, 0);
  return d;
}

/** 30 days before the warranty ends, at 10:00 local time. */
export function warrantyReminderDate(expiration: string): Date {
  const d = addDays(new Date(expiration), -30);
  d.setHours(10, 0, 0, 0);
  return d;
}

export async function scheduleReturnReminder(r: Receipt): Promise<string | null> {
  if (r.status !== 'ACTIVE' || !r.returnDeadline) return null;
  const day = new Date(r.returnDeadline).toLocaleDateString(undefined, { weekday: 'long' });
  return scheduleAt(
    returnReminderDate(r.returnDeadline),
    `Last chance to return to ${r.merchantName}`,
    `Your return window for ${r.itemSummary || r.merchantName} (${formatMoney(r.totalAmount, r.currency)}) closes on ${day}. Tap to open the receipt.`,
    r.id,
  );
}

export async function scheduleWarrantyReminder(r: Receipt): Promise<string | null> {
  if (r.status === 'RETURNED' || !r.warrantyExpiration) return null;
  return scheduleAt(
    warrantyReminderDate(r.warrantyExpiration),
    `Warranty ends next month`,
    `The warranty on ${r.itemSummary || r.merchantName} from ${r.merchantName} expires in 30 days. Everything still working?`,
    r.id,
  );
}
