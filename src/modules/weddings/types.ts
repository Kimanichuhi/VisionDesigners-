export const WEDDING_STATUSES = ['Planning', 'In Progress', 'Completed'] as const;
export type WeddingStatus = (typeof WEDDING_STATUSES)[number];

/** A wedding group order: the groom and his party, each with their own order record. */
export interface Wedding {
  id: string;
  title: string;
  weddingDate: string | null;
  contactName: string;
  contactPhone: string;
  package: string;
  /** Group discount offered, 0–50 %. */
  discountPct: number;
  notes: string;
  status: WeddingStatus;
  createdAt: string;
}

export type WeddingInput = Omit<Wedding, 'id' | 'createdAt'> & { id?: string };

export interface WeddingTotals {
  members: number;
  ready: number;
  total: number;
  paid: number;
  balance: number;
}
