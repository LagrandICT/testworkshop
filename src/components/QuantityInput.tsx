import { useEffect, useId, useState } from 'react';
import type { Result } from '../server/types.ts';

interface Props { label: string; value: number; onCommit: (input: string) => Promise<Result> }

export function QuantityInput({ label, value, onCommit }: Props) {
  const id = useId();
  const [draft, setDraft] = useState(String(value));
  const [message, setMessage] = useState<string>();

  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  async function commit(): Promise<void> {
    if (draft === String(value)) {
      setMessage(undefined);
      return;
    }
    const result = await onCommit(draft);
    setMessage(result.ok ? undefined : result.message);
  }

  return (
    <div className="quantity">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={draft}
        aria-invalid={message ? true : undefined}
        aria-describedby={message ? `${id}-message` : undefined}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => void commit()}
        onKeyDown={(e) => {
          if (e.key === 'Enter') void commit();
        }}
      />
      {message && (
        <p id={`${id}-message`} className="field-error" role="alert">
          {message}
        </p>
      )}
    </div>
  );
}
