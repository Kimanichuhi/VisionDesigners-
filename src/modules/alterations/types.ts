export const ALTERATION_TYPES = ['Hemming', 'Waist Tapering', 'Sleeve Adjust', 'Repair'] as const;
export type AlterationType = (typeof ALTERATION_TYPES)[number];

export const ALTERATION_STATUSES = ['Pending', 'In Progress', 'Completed'] as const;
export type AlterationStatus = (typeof ALTERATION_STATUSES)[number];

export interface AlterationTicket {
  id: string;
  client: string;
  garment: string;
  type: AlterationType;
  due: string;
  /** KES */
  fee: number;
  status: AlterationStatus;
}

export type AlterationInput = Omit<AlterationTicket, 'id' | 'status'>;
