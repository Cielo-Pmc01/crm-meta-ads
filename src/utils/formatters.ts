const sep = (n: number) => Math.round(n).toLocaleString('es-AR');

export const fmtN   = (n: number) => sep(n);
export const fmtARS = (n: number) => '$' + sep(n);
export const fmtBRL = (n: number) => 'R$' + sep(n);

export function sparkPath(vals: number[], w = 64, h = 22): string {
  if (!vals || vals.length < 2) return '';
  const max = Math.max(...vals, 1);
  return vals.map((v, i) => {
    const x = (i / (vals.length - 1)) * w;
    const y = h - (v / max) * h;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');
}
