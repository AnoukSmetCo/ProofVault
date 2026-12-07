import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { Receipt, ReceiptDraft, ReceiptStatus } from '@/features/receipts/types/receipt';
import { computeReturnDeadline, computeWarrantyExpiration } from '@/features/receipts/utils/dates';
import {
  cancelReminder,
  ensureNotificationPermission,
  scheduleReturnReminder,
  scheduleWarrantyReminder,
} from '@/features/receipts/utils/notifications';
import { makeDemoReceipts } from '@/features/receipts/utils/seed';
import { zustandStorage } from '@/lib/storage';

interface ReceiptsState {
  receipts: Receipt[];
  demoSeeded: boolean;
  defaultReturnDays: number;
  defaultWarrantyMonths: number;
  saveReceipt: (draft: ReceiptDraft, id?: string) => Promise<string>;
  setStatus: (id: string, status: ReceiptStatus) => Promise<void>;
  removeReceipt: (id: string) => Promise<void>;
  clearDemo: () => Promise<void>;
  setDefaults: (patch: { defaultReturnDays?: number; defaultWarrantyMonths?: number }) => void;
}

function newId(): string {
  return `r-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

async function withReminders(r: Receipt): Promise<Receipt> {
  await cancelReminder(r.returnNotificationId);
  await cancelReminder(r.warrantyNotificationId);
  const allowed = await ensureNotificationPermission();
  if (!allowed) return { ...r, returnNotificationId: null, warrantyNotificationId: null };
  return {
    ...r,
    returnNotificationId: await scheduleReturnReminder(r),
    warrantyNotificationId: await scheduleWarrantyReminder(r),
  };
}

export const useReceiptsStore = create<ReceiptsState>()(
  persist(
    (set, get) => ({
      // First launch only: once anything is saved, the persisted list replaces this.
      receipts: makeDemoReceipts(),
      demoSeeded: true,
      defaultReturnDays: 30,
      defaultWarrantyMonths: 24,

      saveReceipt: async (draft, id) => {
        const existing = id ? get().receipts.find((r) => r.id === id) : undefined;
        const base: Receipt = {
          ...existing,
          ...draft,
          id: existing?.id ?? newId(),
          returnDeadline: computeReturnDeadline(draft.purchaseDate, draft.returnDays),
          warrantyExpiration: computeWarrantyExpiration(draft.purchaseDate, draft.warrantyMonths),
          status: existing?.status ?? 'ACTIVE',
          createdAt: existing?.createdAt ?? new Date().toISOString(),
        };
        // Save first so the receipt is never lost to a slow permission prompt.
        set((s) => ({
          receipts: existing ? s.receipts.map((r) => (r.id === base.id ? base : r)) : [base, ...s.receipts],
        }));
        const scheduled = await withReminders(base);
        set((s) => ({ receipts: s.receipts.map((r) => (r.id === base.id ? { ...r, ...scheduled } : r)) }));
        return base.id;
      },

      setStatus: async (id, status) => {
        const r = get().receipts.find((x) => x.id === id);
        if (!r) return;
        let next: Receipt = { ...r, status };
        if (status === 'ACTIVE') {
          next = await withReminders(next);
        } else {
          await cancelReminder(r.returnNotificationId);
          next.returnNotificationId = null;
          if (status === 'RETURNED') {
            await cancelReminder(r.warrantyNotificationId);
            next.warrantyNotificationId = null;
          }
        }
        set((s) => ({ receipts: s.receipts.map((x) => (x.id === id ? next : x)) }));
      },

      removeReceipt: async (id) => {
        const r = get().receipts.find((x) => x.id === id);
        set((s) => ({ receipts: s.receipts.filter((x) => x.id !== id) }));
        if (r) {
          await cancelReminder(r.returnNotificationId);
          await cancelReminder(r.warrantyNotificationId);
        }
      },

      clearDemo: async () => {
        const demos = get().receipts.filter((r) => r.isDemo);
        set((s) => ({ receipts: s.receipts.filter((r) => !r.isDemo) }));
        for (const r of demos) {
          await cancelReminder(r.returnNotificationId);
          await cancelReminder(r.warrantyNotificationId);
        }
      },

      setDefaults: (patch) => set(patch),
    }),
    {
      name: 'proofvault-receipts',
      storage: createJSONStorage(() => zustandStorage),
      // Seed the sample receipts once, beside anything already saved.
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<ReceiptsState>;
        if (p.demoSeeded) return { ...current, ...p };
        return { ...current, ...p, receipts: [...makeDemoReceipts(), ...(p.receipts ?? [])], demoSeeded: true };
      },
    },
  ),
);
