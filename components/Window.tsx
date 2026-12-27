/** A retro window frame. The title bar buttons are decoration only. */
export default function Window({ title, step, tone, children }: {
  title: string; step?: number; tone: 'yellow' | 'pink' | 'cyan' | 'lime'; children: React.ReactNode;
}) {
  return (
    <section className={`window ${tone}`}>
      <div className="bar">
        {step && <span className="step">{step}</span>}
        <h2>{title}</h2>
        <span className="dots" aria-hidden="true"><i>_</i><i>□</i><i>✕</i></span>
      </div>
      <div className="body">{children}</div>
    </section>
  );
}
