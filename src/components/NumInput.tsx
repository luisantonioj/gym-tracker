import { useState } from 'react';

const parse = (t: string) => {
  const n = parseFloat(t.replace(',', '.'));
  return Number.isNaN(n) ? null : n;
};

/** Number field that keeps what was typed ("22.") while the parsed value goes to the store. */
export function NumInput({ value, onValue, placeholder, label, decimal = false }: {
  value: number | null; onValue: (n: number | null) => void; placeholder: string; label: string; decimal?: boolean;
}) {
  const [text, setText] = useState('');
  // The draft only wins while it still matches the stored value, so outside changes show up at once.
  const shown = parse(text) === value ? text : String(value ?? '');
  return (
    <input inputMode={decimal ? 'decimal' : 'numeric'} aria-label={label} placeholder={placeholder} value={shown}
      onChange={(e) => {
        const t = e.target.value.replace(decimal ? /[^\d.,]/g : /\D/g, '');
        setText(t);
        onValue(parse(t));
      }}
      onBlur={() => setText('')} />
  );
}
