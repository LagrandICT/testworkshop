import { useEffect, useId, useRef, useState } from 'react';
import { copy } from '../copy.ts';
import type { Result } from '../server/types.ts';

interface Props { label: string; value: number; onCommit: (input: string) => Promise<Result> }

export function QuantityInput({ label, value, onCommit }: Props) {
  const id = useId();
  const [draft, setDraft] = useState(String(value));
  const [message, setMessage] = useState<string>();
  const [commits, setCommits] = useState(0);
  const [pending, setPending] = useState(0);
  const field = useRef<HTMLInputElement>(null);
  const typed = useRef(draft);
  const resync = useRef(false);

  useEffect(() => {
    if (resync.current || document.activeElement !== field.current) setDraft(String(value));
  }, [value, commits]);

  function edit(text: string): void {
    typed.current = text;
    resync.current = false;
    setDraft(text);
    setMessage(undefined);
  }

  async function commit(): Promise<void> {
    if (draft === String(value)) return;
    const sent = draft;
    setPending((n) => n + 1);
    const result = await onCommit(sent).finally(() => setPending((n) => n - 1));
    setMessage(result.ok ? undefined : result.message);
    if (typed.current !== sent) return;
    resync.current = true;
    setCommits((n) => n + 1);
  }

  return (
    <div className="quantity">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        ref={field}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={draft}
        aria-busy={pending > 0 || undefined}
        aria-invalid={message ? true : undefined}
        aria-describedby={message ? `${id}-message` : undefined}
        onChange={(e) => edit(e.target.value)}
        onBlur={() => void commit()}
        onKeyDown={(e) => {
          if (e.key === 'Enter') void commit();
        }}
      />
      {pending > 0 && <span className="busy">{copy.checking}</span>}
      {message && (
        <p id={`${id}-message`} className="field-error" role="alert">
          {message}
        </p>
      )}
    </div>
  );
}
