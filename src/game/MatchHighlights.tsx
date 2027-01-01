import type { ReactNode } from 'react';

export type MatchHighlight = {
  minute: number;
  text: string;
  kind: 'goal' | 'chance' | 'skill' | 'full-time';
};

type Props = {
  highlights: MatchHighlight[];
  currentMinute: number;
};

const labels: Record<MatchHighlight['kind'], string> = {
  goal: 'GOAL',
  chance: 'ATTACK',
  skill: 'SKILL',
  'full-time': 'FULL TIME',
};

export default function MatchHighlights({ highlights, currentMinute }: Props) {
  return (
    <section className="highlights-panel" aria-label="Match highlights timeline">
      <div className="highlights-heading">
        <div>
          <span className="eyebrow">KEY MOMENTS</span>
          <h3>Match highlights</h3>
        </div>
        <span className="highlights-clock">{String(currentMinute).padStart(2, '0')}’</span>
      </div>
      {highlights.length ? (
        <div className="highlights-track">
          {highlights.map((item, index) => (
            <article className={'highlight-item highlight-' + item.kind} key={item.minute + '|' + item.text}>
              <span className="highlight-dot" aria-hidden="true" />
              <div className="highlight-copy">
                <span className="highlight-meta">{String(item.minute).padStart(2, '0')}’ · {labels[item.kind]}</span>
                <p>{item.text}</p>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <p className="highlights-empty">The timeline will collect goals, attacking moments and skill plays as the match unfolds.</p>
      )}
      <div className="highlights-footer"><span>{highlights.length} recorded moments</span><span>LIVE MATCH LOG</span></div>
    </section>
  );
}
