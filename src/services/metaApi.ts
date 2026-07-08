import { MESSAGES_OBJECTIVES } from '@/config/brands';
import type { LoadedData } from '@/types';

const N8N_API_URL = 'https://n8ntm.iadventurecentersx.com/webhook/meta-ads-api';

export async function loadAll(period: string, accessToken: string): Promise<LoadedData> {
  const res = await fetch(N8N_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ period }),
  });
  if (!res.ok) throw new Error(`Error al cargar datos del CRM (${res.status})`);
  const json = await res.json();
  if (!json.ok) throw new Error('El backend de n8n devolvió un error');

  return {
    accounts: json.accounts,
    byExcursion: json.byExcursion,
    byBrandPeriod: json.byBrandPeriod,
    byBrandYear: json.byBrandYear,
    byCampaigns: json.byCampaigns,
    byCampaignStatus: json.byCampaignStatus,
    byCampaignObjective: json.byCampaignObjective,
  };
}

export function isMessagesCampaign(
  name: string,
  byCampaignObjective: Record<string, string>,
  byCampaigns: Record<string, { msgs: number }>,
): boolean {
  const obj = byCampaignObjective[name];
  if (obj) return MESSAGES_OBJECTIVES.has(obj);
  return (byCampaigns[name]?.msgs ?? 0) > 0;
}

export function exportCSV(data: LoadedData, period: string): void {
  const rows = [['Tipo','Nombre','Marca','Mensajes','Inversión','CPL','Período']];
  for (const [brand, v] of Object.entries(data.byBrandPeriod)) {
    const cpl = v.msgs > 0 ? (v.spend / v.msgs).toFixed(0) : '';
    rows.push(['Marca', brand, brand, String(v.msgs), v.spend.toFixed(0), cpl, period]);
  }
  for (const [name, v] of Object.entries(data.byCampaigns)) {
    const cpl = v.msgs > 0 ? (v.spend / v.msgs).toFixed(0) : '';
    rows.push(['Campaña', name, v.brand ?? '', String(v.msgs), v.spend.toFixed(0), cpl, period]);
  }
  const csv = rows.map(r => r.map(c => `"${String(c).replace(/"/g,'""')}"`).join(',')).join('\n');
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `cielo-ads-${period}-${new Date().toISOString().slice(0,10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
