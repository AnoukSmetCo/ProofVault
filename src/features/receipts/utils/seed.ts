import type { Receipt } from '@/features/receipts/types/receipt';
import {
  addDays,
  addMonths,
  computeReturnDeadline,
  computeWarrantyExpiration,
  startOfDay,
} from '@/features/receipts/utils/dates';

function demo(
  id: string,
  merchantName: string,
  itemSummary: string,
  purchased: Date,
  returnDays: number,
  warrantyMonths: number,
  totalAmount: number,
  notes: string,
): Receipt {
  const purchaseDate = startOfDay(purchased).toISOString();
  return {
    id,
    merchantName,
    itemSummary,
    purchaseDate,
    returnDays,
    returnDeadline: computeReturnDeadline(purchaseDate, returnDays),
    warrantyMonths,
    warrantyExpiration: computeWarrantyExpiration(purchaseDate, warrantyMonths),
    totalAmount,
    currency: 'EUR',
    imageUri: null,
    notes,
    status: 'ACTIVE',
    isDemo: true,
    createdAt: new Date().toISOString(),
  };
}

/** Three sample receipts, dated relative to the first launch so every state shows. */
export function makeDemoReceipts(now = new Date()): Receipt[] {
  return [
    demo('demo-zara', 'Zara', 'Wool blend coat, charcoal, M', addDays(now, -28), 30, 24, 89.9, 'Tags still on. Bag in the hall cupboard.'),
    demo('demo-mediamarkt', 'MediaMarkt', 'Sony WH-1000XM5 headphones', addDays(now, -25), 30, 24, 329.0, 'Serial S01-4471923-B'),
    demo('demo-bosch', 'Bosch', 'Serie 6 heat pump dryer', addMonths(now, -14), 30, 36, 749.0, 'Extended to 3 years with registration. Order BO-2208731.'),
  ];
}
