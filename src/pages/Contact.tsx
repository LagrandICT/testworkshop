import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { api } from '../api/index.ts';
import { Notice } from '../components/Notice.tsx';
import { copy } from '../copy.ts';
import { usePageTitle } from '../page-title.ts';
import { CONTACT_FIELDS, type ContactErrors, type ContactMessage } from '../server/contact.ts';

const FIELDS: { name: keyof ContactMessage; label: string; type: string; autoComplete?: string }[] = [
  { name: 'naam', label: copy.fieldName, type: 'text', autoComplete: 'name' },
  { name: 'email', label: copy.fieldEmail, type: 'email', autoComplete: 'email' },
  { name: 'bericht', label: copy.fieldMessage, type: 'textarea' },
];

// A new visit to /contact, also from the page itself, starts with an empty form.
export function Contact() {
  return <ContactForm key={useLocation().key} />;
}

function ContactForm() {
  const [values, setValues] = useState<ContactMessage>({ naam: '', email: '', bericht: '' });
  const [errors, setErrors] = useState<ContactErrors>({});
  const [failed, setFailed] = useState(false);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [focusTick, setFocusTick] = useState(0);
  usePageTitle(copy.contactTitle);

  useEffect(() => {
    if (sent) document.getElementById('main')?.focus();
  }, [sent]);

  useEffect(() => {
    if (focusTick === 0) return;
    const first = CONTACT_FIELDS.find((name) => errors[name]);
    if (first) document.getElementById(`field-${first}`)?.focus();
  }, [focusTick, errors]);

  async function submit(event: FormEvent): Promise<void> {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setFailed(false);
    let result: Awaited<ReturnType<typeof api.contact>>;
    try {
      result = await api.contact(values);
    } catch {
      setBusy(false);
      setErrors({});
      setFailed(true);
      return;
    }
    setBusy(false);
    if (result.ok) {
      setSent(true);
      return;
    }
    setErrors(result.errors);
    setFocusTick((n) => n + 1);
  }

  if (sent) {
    return (
      <section>
        <h1>{copy.contactTitle}</h1>
        <Notice>{copy.contactThanks}</Notice>
        <p>
          <Link to="/">{copy.contactToShop}</Link>
        </p>
      </section>
    );
  }

  const set = (name: keyof ContactMessage, value: string): void => setValues((v) => ({ ...v, [name]: value }));

  return (
    <section>
      <h1>{copy.contactTitle}</h1>
      <p>{copy.contactIntro}</p>
      {failed && <Notice kind="error">{copy.apiFailed}</Notice>}
      <form className="form" noValidate onSubmit={(e) => void submit(e)}>
        {FIELDS.map((f) => {
          const props = {
            id: `field-${f.name}`,
            value: values[f.name],
            'aria-invalid': errors[f.name] ? true : undefined,
            'aria-describedby': errors[f.name] ? `error-${f.name}` : undefined,
          };
          return (
            <div className="field" key={f.name}>
              <label htmlFor={props.id}>{f.label}</label>
              {f.type === 'textarea' ? (
                <textarea {...props} rows={6} onChange={(e) => set(f.name, e.target.value)} />
              ) : (
                <input {...props} type={f.type} autoComplete={f.autoComplete} onChange={(e) => set(f.name, e.target.value)} />
              )}
              {errors[f.name] && (
                <p id={`error-${f.name}`} className="field-error">
                  {errors[f.name]}
                </p>
              )}
            </div>
          );
        })}
        <button type="submit" className="primary" disabled={busy}>
          {busy ? copy.checking : copy.sendMessage}
        </button>
      </form>
    </section>
  );
}
