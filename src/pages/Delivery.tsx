import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/index.ts';
import { writeCheckout, readCheckout } from '../checkout-store.ts';
import { EmptyBasket } from '../components/EmptyBasket.tsx';
import { Notice } from '../components/Notice.tsx';
import { useBasket } from '../basket-context.tsx';
import { copy } from '../copy.ts';
import { usePageTitle } from '../page-title.ts';
import { now } from '../server/clock.ts';
import { earliestDelivery } from '../server/delivery.ts';
import type { DeliveryDetails } from '../server/types.ts';

type Errors = Partial<Record<keyof DeliveryDetails, string>>;

const FIELDS: { name: keyof DeliveryDetails; label: string; type: string; autoComplete: string }[] = [
  { name: 'name', label: copy.fieldName, type: 'text', autoComplete: 'name' },
  { name: 'street', label: copy.fieldStreet, type: 'text', autoComplete: 'street-address' },
  { name: 'postcode', label: copy.fieldPostcode, type: 'text', autoComplete: 'postal-code' },
  { name: 'city', label: copy.fieldCity, type: 'text', autoComplete: 'address-level2' },
  { name: 'email', label: copy.fieldEmail, type: 'email', autoComplete: 'email' },
];

export function Delivery() {
  const { cart, failed } = useBasket();
  const navigate = useNavigate();
  const earliest = earliestDelivery(now());
  const [values, setValues] = useState<DeliveryDetails>(
    () => {
      const saved = readCheckout()?.details;
      if (!saved) return { name: '', street: '', postcode: '', city: '', email: '', deliveryDate: earliest };
      return { ...saved, deliveryDate: saved.deliveryDate < earliest ? earliest : saved.deliveryDate };
    },
  );
  const [errors, setErrors] = useState<Errors>({});
  const [message, setMessage] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [focusTick, setFocusTick] = useState(0);
  usePageTitle(copy.deliveryTitle);

  useEffect(() => {
    if (focusTick === 0) return;
    const first = [...FIELDS.map((f) => f.name), 'deliveryDate' as const].find((name) => errors[name]);
    if (first) document.getElementById(`field-${first}`)?.focus();
  }, [focusTick, errors]);

  if (!cart && failed) return <Notice kind="error">{copy.apiFailed}</Notice>;
  if (!cart) return <p>{copy.loading}</p>;
  if (cart.lines.length === 0) return <EmptyBasket />;

  async function submit(event: FormEvent): Promise<void> {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    let result: Awaited<ReturnType<typeof api.validateDelivery>>;
    try {
      result = await api.validateDelivery(values);
    } catch {
      setBusy(false);
      setErrors({});
      setMessage(copy.apiFailed);
      return;
    }
    setBusy(false);
    if (result.ok) {
      writeCheckout({ details: values });
      navigate('/betalen');
      return;
    }
    setErrors(result.errors);
    setMessage(result.message);
    setFocusTick((n) => n + 1);
  }

  const set = (name: keyof DeliveryDetails, value: string): void => setValues((v) => ({ ...v, [name]: value }));
  const describedBy = (name: string, extra?: string): string | undefined => {
    const ids = [errors[name as keyof DeliveryDetails] ? `error-${name}` : undefined, extra].filter(Boolean);
    return ids.length > 0 ? ids.join(' ') : undefined;
  };

  return (
    <section>
      <h1>{copy.deliveryTitle}</h1>
      {message && <Notice kind="error">{message}</Notice>}
      <form className="form" noValidate onSubmit={(e) => void submit(e)}>
        {FIELDS.map((f) => (
          <div className="field" key={f.name}>
            <label htmlFor={`field-${f.name}`}>{f.label}</label>
            <input
              id={`field-${f.name}`}
              type={f.type}
              autoComplete={f.autoComplete}
              value={values[f.name]}
              aria-invalid={errors[f.name] ? true : undefined}
              aria-describedby={describedBy(f.name)}
              onChange={(e) => set(f.name, e.target.value)}
            />
            {errors[f.name] && (
              <p id={`error-${f.name}`} className="field-error">
                {errors[f.name]}
              </p>
            )}
          </div>
        ))}
        <div className="field">
          <label htmlFor="field-deliveryDate">{copy.fieldDeliveryDate}</label>
          <input
            id="field-deliveryDate"
            type="date"
            min={earliest}
            value={values.deliveryDate}
            aria-invalid={errors.deliveryDate ? true : undefined}
            aria-describedby={describedBy('deliveryDate', 'hint-deliveryDate')}
            onChange={(e) => set('deliveryDate', e.target.value)}
          />
          <p id="hint-deliveryDate" className="muted">
            {copy.deliveryDateHint}
          </p>
          {errors.deliveryDate && (
            <p id="error-deliveryDate" className="field-error">
              {errors.deliveryDate}
            </p>
          )}
        </div>
        <button type="submit" className="primary" disabled={busy}>
          {busy ? copy.checking : copy.toPayment}
        </button>
      </form>
    </section>
  );
}
