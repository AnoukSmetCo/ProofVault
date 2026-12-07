export type ReceiptStatus = 'ACTIVE' | 'RETURNED' | 'ARCHIVED';

export type Currency = 'EUR' | 'USD' | 'GBP';

export interface Receipt {
  id: string;
  merchantName: string;
  itemSummary: string;
  /** ISO date string (start of the purchase day). */
  purchaseDate: string;
  /** 0 when the item can't be returned. */
  returnDays: number;
  /** Computed from purchaseDate + returnDays; null when non-returnable. */
  returnDeadline: string | null;
  /** 0 when there is no warranty. */
  warrantyMonths: number;
  /** Computed from purchaseDate + warrantyMonths; null when there is no warranty. */
  warrantyExpiration: string | null;
  totalAmount: number;
  currency: Currency;
  imageUri: string | null;
  /** A PDF receipt or invoice kept in the app's documents folder. */
  pdfUri?: string | null;
  pdfName?: string | null;
  notes?: string;
  status: ReceiptStatus;
  /** True for the sample receipts seeded on first launch. */
  isDemo?: boolean;
  returnNotificationId?: string | null;
  warrantyNotificationId?: string | null;
  createdAt: string;
}

export type ReceiptDraft = Omit<
  Receipt,
  'id' | 'returnDeadline' | 'warrantyExpiration' | 'status' | 'createdAt' | 'returnNotificationId' | 'warrantyNotificationId'
>;
