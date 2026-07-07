import { fmtN, fmtARS, sparkPath } from '@/utils/formatters';
import type { AccountData } from '@/types';

interface Props {
  accounts: AccountData[];
}

function Sparkline({ vals, color }: { vals: number[]; color: string }) {
  const pts = sparkPath(vals);
  if (!pts) return <span />;
  return (
    <svg width="64" height="22" style={{ opacity: 0.6 }}>
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function KPICard({
  label, val, color, delta, spark, sub,
}: {
  label: string; val: string; color: string;
  delta?: string; spark?: number[] | null; sub: string;
}) {
  return (
    <div className="kpi-card">
      <div className="kpi-top">
        <span className="kpi-label">{label}</span>
        <span className="kpi-dot" style={{ background: color }} />
      </div>
      <div className="kpi-mid">
        <span className="kpi-val" style={{ color }}>{val}</span>
        {spark ? <Sparkline vals={spark} color={color} /> : <span />}
      </div>
      <div className="kpi-bot">
        {delta && (
          <span className="kpi-delta" style={{ background: `${color}1a`, color }}>{delta}</span>
        )}
        <span className="kpi-sub">{sub}</span>
      </div>
    </div>
  );
}

export function KPIGrid({ accounts }: Props) {
  const totalMsgs    = accounts.reduce((s, a) => s + a.msgs, 0);
  const totalSpendARS = accounts.filter(a => a.currency === 'ARS').reduce((s, a) => s + a.spend, 0);
  const totalSpendBRL = accounts.filter(a => a.currency === 'BRL').reduce((s, a) => s + a.spend, 0);
  const totalImpr    = accounts.reduce((s, a) => s + a.impr, 0);
  const totalClicks  = accounts.reduce((s, a) => s + a.clicks, 0);
  const ctr          = totalImpr > 0 ? ((totalClicks / totalImpr) * 100).toFixed(1) : '0.0';

  const monthlyMsgs = new Array(12).fill(0) as number[];
  for (const acc of accounts) {
    for (let m = 0; m < 12; m++) monthlyMsgs[m] += (acc.monthlyMsgs?.[m] ?? 0);
  }
  const monthlySpendARS = new Array(12).fill(0) as number[];
  for (const acc of accounts.filter(a => a.currency === 'ARS')) {
    for (let m = 0; m < 12; m++) monthlySpendARS[m] += (acc.monthlySpend?.[m] ?? 0);
  }

  const spendSub = totalSpendBRL > 0 ? `+ R$${fmtN(totalSpendBRL)} BR` : 'Período seleccionado';

  return (
    <div id="kpi-grid" className="kpi-grid">
      <KPICard label="Mensajes totales"  val={fmtN(totalMsgs)}      color="#2fe6b0" delta="+12%" spark={monthlyMsgs}     sub="Período seleccionado" />
      <KPICard label="Inversión ARS"     val={fmtARS(totalSpendARS)} color="#c2f74b"              spark={monthlySpendARS}  sub={spendSub} />
      <KPICard label="Impresiones"       val={fmtN(totalImpr)}       color="#5b9dff"              spark={monthlyMsgs.map((_, i) => totalImpr / 12 * (0.7 + i * 0.025))} sub="Período seleccionado" />
      <KPICard label="CTR"               val={`${ctr}%`}             color="#ff8a4c"                                       sub={`${fmtN(totalClicks)} clicks`} />
    </div>
  );
}
