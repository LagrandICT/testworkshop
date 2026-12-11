import { copy } from '../copy.ts';
import { validEmail } from './orders.ts';

export interface ContactMessage { naam: string; email: string; bericht: string }

export type ContactErrors = Partial<Record<keyof ContactMessage, string>>;

export const CONTACT_FIELDS: (keyof ContactMessage)[] = ['naam', 'email', 'bericht'];

// Checks a contact message; nothing is stored or sent anywhere.
export function sendContact(m: ContactMessage): { ok: true } | { ok: false; errors: ContactErrors } {
  const errors: ContactErrors = {};
  for (const field of CONTACT_FIELDS) {
    if (m[field].trim() === '') errors[field] = copy.fieldRequired;
  }
  if (!errors.email && !validEmail(m.email.trim())) errors.email = copy.emailInvalid;
  return Object.keys(errors).length === 0 ? { ok: true } : { ok: false, errors };
}
