import Link from 'next/link';
import Section from '@/components/Section';
import { PLUGINS } from '@/lib/plugins';

export default function Plugins() {
  return (
    <main>
      <header className="grid"><h1>Plugins.</h1><p className="lead">Tools that make things for your channels.</p></header>
      <Section title="Your plugins" step={1}>
        <div className="plugins">
          {PLUGINS.map((p) => (
            <Link key={p.slug} href={`/plugins/${p.slug}`} className="plugin">
              <span className="bars" aria-hidden="true"><i /><i /><i /><i /><i /></span>
              <strong>{p.name} →</strong>
              <span>{p.about}</span>
            </Link>
          ))}
          <div className="plugin empty"><strong>More soon</strong><span>New tools will appear here.</span></div>
        </div>
      </Section>
    </main>
  );
}
