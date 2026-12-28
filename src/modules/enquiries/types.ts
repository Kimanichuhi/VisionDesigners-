export const ENQUIRY_TOPICS = ['General', 'Pricing', 'Weddings & groups', 'Existing order', 'Other'] as const;
export type EnquiryTopic = (typeof ENQUIRY_TOPICS)[number];

export const ENQUIRY_STATUSES = ['New', 'Replied', 'Closed'] as const;
export type EnquiryStatus = (typeof ENQUIRY_STATUSES)[number];

export interface Enquiry {
  id: string;
  name: string;
  phone: string;
  email: string;
  topic: EnquiryTopic;
  message: string;
  status: EnquiryStatus;
  /** ISO timestamp */
  createdAt: string;
}

/** What a visitor submits from the contact form. */
export interface EnquiryInput {
  name: string;
  phone: string;
  email: string;
  topic: EnquiryTopic;
  message: string;
}
