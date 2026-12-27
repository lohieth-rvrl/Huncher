/** One row of the grid: number and title on the left, content on the right. */
export default function Section({ title, step, children }: { title: string; step?: number; children: React.ReactNode }) {
  return (
    <section className="grid step">
      <div className="head">
        {step && <span className="num" aria-hidden="true">{String(step).padStart(2, '0')}</span>}
        <h2>{title}</h2>
      </div>
      <div className="content">{children}</div>
    </section>
  );
}
