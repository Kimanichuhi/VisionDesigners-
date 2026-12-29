'use client';

import { createContext, useContext, type ReactNode } from 'react';
import { DEFAULT_CONTACT } from '../services/defaults';
import type { ContactContent } from '../types';

const ContactContext = createContext<ContactContent>(DEFAULT_CONTACT);

/** Makes the shop's (editable) contact details available to browser components. */
export function ContactProvider({ contact, children }: { contact: ContactContent; children: ReactNode }) {
  return <ContactContext.Provider value={contact}>{children}</ContactContext.Provider>;
}

export const useContact = (): ContactContent => useContext(ContactContext);
