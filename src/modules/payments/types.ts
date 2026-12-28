/** One M-Pesa STK Push result, parsed from Safaricom's Daraja callback. */
export interface MpesaPayment {
  status: 'success' | 'failed';
  merchantRequestId: string;
  checkoutRequestId: string;
  resultCode: number;
  resultDesc: string;
  /** Only on success */
  receiptNumber?: string;
  amount?: number;
  phone?: string;
  transactionDate?: string;
}

/** A stored Daraja callback, as listed on the Payments tab. */
export interface ReceivedPayment {
  id: number;
  status: 'success' | 'failed';
  receiptNumber: string | null;
  amount: number | null;
  phone: string | null;
  resultDesc: string;
  createdAt: string;
}

export interface PaymentTotals {
  collected: number;
  pending: number;
  fullyPaid: number;
}
