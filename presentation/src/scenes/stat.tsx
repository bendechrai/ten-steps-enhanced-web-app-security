/** One big figure with what it means and where it comes from, shared by the opening and the steps. */
import type { ReactNode } from 'react';
import './stat.css';

export function Stat({ id, figure, says, source, hidden = false, className = '' }: {
  id: string;
  figure: string;
  says: ReactNode;
  source: string;
  hidden?: boolean;
  className?: string;
}) {
  return (
    <section className={`stat ${className}`.trim()} id={id} style={hidden ? { opacity: 0 } : undefined}>
      <b className="stat-figure">{figure}</b>
      <p className="stat-says">{says}</p>
      <p className="stat-source">{source}</p>
    </section>
  );
}
