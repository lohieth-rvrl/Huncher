'use client';

export type Option = { value: string; label: string; image?: string; note?: string };

/** A row of buttons to pick one option, used instead of a dropdown. */
export default function Choice({ label, name, value, options, onChange }: {
  label: string; name: string; value: string; options: Option[]; onChange: (value: string) => void;
}) {
  return (
    <fieldset className="choice">
      <legend>{label}</legend>
      {options.length === 0 && <span className="hint">Nothing to choose yet.</span>}
      {options.map((o) => (
        <label key={o.value} className={`chip ${value === o.value ? 'on' : ''}`}>
          <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} />
          {o.image && <img src={o.image} alt="" width={32} height={32} referrerPolicy="no-referrer" />}
          <span>{o.label}{o.note && <small>{o.note}</small>}</span>
        </label>
      ))}
    </fieldset>
  );
}
