export function fmtN(n) {
  if (n >= 1_000_000) return (n/1_000_000).toFixed(1).replace(/\.0$/,'') + 'M';
  if (n >= 1_000)     return (n/1_000).toFixed(1).replace(/\.0$/,'') + 'k';
  return String(Math.round(n));
}

export function fmtARS(n) {
  if (n >= 1_000_000) return '$' + (n/1_000_000).toFixed(1) + 'M';
  if (n >= 1_000)     return '$' + Math.round(n/1_000) + 'k';
  return '$' + Math.round(n);
}

export function fmtBRL(n) {
  if (n >= 1_000_000) return 'R$' + (n/1_000_000).toFixed(1) + 'M';
  if (n >= 1_000)     return 'R$' + Math.round(n/1_000) + 'k';
  return 'R$' + Math.round(n);
}

export function fmtM(n) {
  if (n >= 1_000_000) return (n/1_000_000).toFixed(1) + 'M';
  if (n >= 1_000)     return Math.round(n/1_000) + 'k';
  return String(Math.round(n));
}

export function hx(s) {
  return String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

export function sparkPath(vals, w=64, h=22) {
  if (!vals || vals.length < 2) return '';
  const max = Math.max(...vals, 1);
  const pts = vals.map((v, i) => {
    const x = (i / (vals.length-1)) * w;
    const y = h - (v / max) * h;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  return pts.join(' ');
}
