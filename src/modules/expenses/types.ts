export const EXPENSE_CATEGORIES = ['Fabric & materials', 'Rent', 'Wages', 'Utilities', 'Transport', 'Marketing', 'Equipment', 'Other'] as const;
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export const EXPENSE_METHODS = ['M-Pesa', 'Cash', 'Bank'] as const;
export type ExpenseMethod = (typeof EXPENSE_METHODS)[number];

export interface Expense {
  id: string;
  /** YYYY-MM-DD */
  date: string;
  category: ExpenseCategory;
  description: string;
  /** KES, whole shillings */
  amount: number;
  method: ExpenseMethod;
}

export type ExpenseInput = Omit<Expense, 'id'>;
