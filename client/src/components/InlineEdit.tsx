import { type KeyboardEvent, useEffect, useRef, useState } from "react";

interface Props {
  value: string;
  label: string;
  onSave(value: string): void;
  className?: string;
  maxLength?: number;
}

/** Text that turns into an input when clicked. Enter saves, Escape cancels. */
export function InlineEdit({ value, label, onSave, className, maxLength = 120 }: Props) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) inputRef.current?.select();
  }, [editing]);

  function commit() {
    const trimmed = draft.trim();
    setEditing(false);
    if (trimmed && trimmed !== value) onSave(trimmed);
    else setDraft(value);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") commit();
    if (event.key === "Escape") {
      setDraft(value);
      setEditing(false);
    }
  }

  if (editing) {
    return (
      <input
        ref={inputRef}
        className={`input inline-edit-input ${className ?? ""}`}
        aria-label={label}
        value={draft}
        maxLength={maxLength}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={handleKeyDown}
      />
    );
  }

  return (
    <button
      type="button"
      className={`inline-edit ${className ?? ""}`}
      title="Click to rename"
      aria-label={`${label}: ${value}`}
      onClick={() => {
        setDraft(value);
        setEditing(true);
      }}
    >
      {value}
    </button>
  );
}
