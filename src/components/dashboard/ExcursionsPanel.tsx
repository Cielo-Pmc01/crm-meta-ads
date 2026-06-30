import { fmtN } from '@/utils/formatters';
import type { ExcursionData } from '@/types';

interface Props {
  byExcursion: Record<string, ExcursionData>;
}

export function ExcursionsPanel({ byExcursion }: Props) {
  const rows = Object.entries(byExcursion)
    .sort((a, b) => b[1].msgs - a[1].msgs)
    .slice(0, 8);

  if (!rows.length) {
    return <div style={{ color: 'var(--muted)', fontSize: 12, padding: 12 }}>Sin datos</div>;
  }

  const maxMsgs = Math.max(...rows.map(([, v]) => v.msgs), 1);

  return (
    <div id="exc-list" className="exc-list">
      {rows.map(([exc, v]) => {
        const pct = Math.round((v.msgs / maxMsgs) * 100);
        return (
          <div key={exc} className="exc-row">
            <span className="exc-name" title={exc}>{exc}</span>
            <div className="exc-bar-wrap">
              <div className="exc-bar-fill" style={{ width: `${pct}%` }} />
            </div>
            <span className="exc-msgs">{fmtN(v.msgs)}</span>
          </div>
        );
      })}
    </div>
  );
}
