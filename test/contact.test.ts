// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { copy } from '../src/copy.ts';
import { sendContact } from '../src/server/contact.ts';
import { handle } from '../src/server/http.ts';

const message = (over: Partial<Record<'naam' | 'email' | 'bericht', string>> = {}) => ({
  naam: 'Sanne de Vries',
  email: 'sanne@example.nl',
  bericht: 'Is de Tent Horizon er ook in het groen?',
  ...over,
});

const post = (body: unknown) => handle({ method: 'POST', path: 'contact', query: new URLSearchParams(), body });

describe('sendContact', () => {
  it('accepts a full message', () => {
    expect(sendContact(message())).toEqual({ ok: true });
    expect(post(message())).toEqual({ status: 200, body: { ok: true } });
  });

  it.each(['naam', 'email', 'bericht'] as const)('refuses an empty %s', (field) => {
    expect(sendContact(message({ [field]: '  ' }))).toEqual({ ok: false, errors: { [field]: copy.fieldRequired } });
    expect(post(message({ [field]: '' }))).toEqual({ status: 422, body: { ok: false, errors: { [field]: copy.fieldRequired } } });
  });

  it('refuses an email without an @', () => {
    expect(sendContact(message({ email: 'sanne.example.nl' }))).toEqual({ ok: false, errors: { email: copy.emailInvalid } });
  });

  it('accepts an email with a space as delivery does', () => {
    expect(sendContact(message({ email: 'sanne @example.nl' }))).toEqual({ ok: true });
  });

  it('answers 400 to a body that is not a message', () => {
    expect(post({ naam: 'Sanne' }).status).toBe(400);
  });
});
