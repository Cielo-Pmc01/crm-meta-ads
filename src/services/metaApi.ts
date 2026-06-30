import { API_BASE, BRAND_ACCOUNTS, ACC_BUDGETS, PERIODS, MESSAGES_OBJECTIVES } from '@/config/brands';
import type { AccountData, CampaignData, ExcursionData, LoadedData, BrandStats } from '@/types';

const ACC_STATUS_MAP: Record<number, { label: string; cls: string }> = {
  1:   { label: 'Activa',                cls: 'ACTIVE'   },
  2:   { label: 'Desactivada',           cls: 'DISABLED' },
  3:   { label: 'Sin pago / Pendiente',  cls: 'DISABLED' },
  7:   { label: 'En revisión de riesgo', cls: 'DISABLED' },
  8:   { label: 'Pago pendiente',        cls: 'DISABLED' },
  9:   { label: 'Gracia de pago',        cls: 'DISABLED' },
  100: { label: 'Por cerrar',            cls: 'DISABLED' },
  101: { label: 'Cerrada',              cls: 'DISABLED' },
};

const DISABLE_REASON_MAP: Record<number, string> = {
  1: 'Política de integridad',
  2: 'Revisión de IP/derechos',
  3: 'Falta de pago',
  4: 'Cuenta suspendida',
  5: 'Revisión AFC',
  6: 'Integridad del negocio',
  7: 'Cierre permanente',
};

type MetaAction = { action_type: string; value?: string };

function extractMessages(actions: MetaAction[] | undefined): number {
  if (!Array.isArray(actions)) return 0;
  const PRIORITY = [
    'onsite_conversion.messaging_conversation_started_7d',
    'onsite_conversion.total_messaging_connection',
    'onsite_conversion.messaging_first_reply',
    'whatsapp_message',
  ];
  for (const t of PRIORITY) {
    const a = actions.find(a => a.action_type === t);
    if (a && parseInt(a.value ?? '0') > 0) return parseInt(a.value!);
  }
  return 0;
}

async function fetchAccountInfo(accId: string, token: string) {
  const v = window.META_CONFIG.API_VERSION;
  const base = `${API_BASE}/${v}/act_${accId}`;
  const [accRes, campRes] = await Promise.all([
    fetch(`${base}?fields=account_status,disable_reason,name,currency,balance,is_prepay_account&access_token=${token}`),
    fetch(`${base}/campaigns?fields=name,effective_status,objective&limit=500&access_token=${token}`),
  ]);
  const [accJson, campJson] = await Promise.all([accRes.json(), campRes.json()]);
  if (accJson.error) throw new Error(accJson.error.message);
  const campaigns: Array<{ name: string; effective_status: string; objective: string }> = campJson.data || [];
  const accountPaused = campaigns.length > 0 && campaigns.some(c => c.effective_status === 'ACCOUNT_PAUSED');
  const noPrepayFunds = !!accJson.is_prepay_account && parseFloat(accJson.balance || '0') === 0;
  return { ...accJson, accountPaused, noPrepayFunds, campaigns };
}

type InsightRow = {
  campaign_name?: string;
  ad_name?: string;
  spend?: string;
  impressions?: string;
  clicks?: string;
  actions?: MetaAction[];
};

async function fetchInsights(accId: string, token: string, since: string, until: string): Promise<InsightRow[]> {
  const fields = 'campaign_name,ad_name,spend,impressions,clicks,actions';
  const v = window.META_CONFIG.API_VERSION;
  const url = `${API_BASE}/${v}/act_${accId}/insights`
    + `?fields=${fields}&time_range={"since":"${since}","until":"${until}"}`
    + `&level=ad&limit=500&access_token=${token}`;
  const r = await fetch(url);
  const j = await r.json();
  if (j.error) throw new Error(`[${accId}] ${j.error.message}`);
  return j.data || [];
}

async function fetchMonthly(accId: string, token: string): Promise<InsightRow[][]> {
  const now = new Date();
  const year = now.getFullYear();
  const currentMonth = now.getMonth();
  const results = [];
  for (let m = 0; m <= currentMonth; m++) {
    const since = `${year}-${String(m+1).padStart(2,'0')}-01`;
    const lastDay = new Date(year, m+1, 0).getDate();
    const until = `${year}-${String(m+1).padStart(2,'0')}-${String(lastDay).padStart(2,'0')}`;
    results.push(fetchInsights(accId, token, since, until).catch(() => []));
  }
  const filled = await Promise.all(results);
  while (filled.length < 12) filled.push([]);
  return filled;
}

export async function loadAll(period: string): Promise<LoadedData> {
  const cfg = window.META_CONFIG;
  if (!cfg) throw new Error('config.js no cargado');

  const p = PERIODS.find(x => x.key === period) ?? PERIODS[2];
  const since = p.since();
  const until = p.until();

  const byExcursion: Record<string, ExcursionData> = {};
  const byCampaigns: Record<string, CampaignData> = {};
  const byCampaignStatus: Record<string, string> = {};
  const byCampaignObjective: Record<string, string> = {};
  const byBrandYear: Record<string, number[]> = {};
  const byBrandPeriod: Record<string, BrandStats> = {};

  const accountResults = await Promise.allSettled(
    cfg.accounts.map(async (acc) => {
      const token = cfg.tokens[acc.tokenKey];
      const accId = acc.id.replace(/^act_/, '');
      const [accountInfo, rows, monthly] = await Promise.all([
        fetchAccountInfo(accId, token).catch(() => null),
        fetchInsights(accId, token, since, until).catch(() => []),
        fetchMonthly(accId, token),
      ]);
      return { acc, accountInfo, rows, monthly };
    })
  );

  const accList: AccountData[] = [];

  for (const res of accountResults) {
    if (res.status === 'rejected') {
      console.warn('Cuenta fallida:', res.reason);
      continue;
    }
    const { acc, accountInfo, rows, monthly } = res.value;
    const shortId = acc.id.replace(/^act_/, '');
    const cur = acc.currency ?? ACC_BUDGETS[shortId] ?? 'ARS';

    let statusCls   = 'UNKNOWN';
    let statusLabel = 'Sin datos';
    let statusNote: string | null = null;

    if (accountInfo) {
      const apiStatus = accountInfo.account_status as number;
      const mapped = ACC_STATUS_MAP[apiStatus];
      if (mapped) {
        statusCls   = mapped.cls;
        statusLabel = mapped.label;
      } else if (apiStatus !== undefined) {
        statusCls   = 'UNKNOWN';
        statusLabel = `Estado ${apiStatus}`;
      }
      if (statusCls === 'ACTIVE' && accountInfo.noPrepayFunds) {
        statusCls   = 'DISABLED';
        statusLabel = 'Sin fondos';
        statusNote  = 'Cuenta prepaga sin saldo';
      }
      if (statusCls === 'ACTIVE' && accountInfo.accountPaused) {
        statusCls   = 'DISABLED';
        statusLabel = 'Desactivada';
        statusNote  = 'Cuenta pausada por Meta';
      }
      const reason = accountInfo.disable_reason as number;
      if (reason && reason !== 0) {
        statusNote = DISABLE_REASON_MAP[reason] ?? `Código ${reason}`;
      }
    }

    if (acc.overrideStatus === 'PAUSED' && statusCls === 'ACTIVE') {
      statusCls   = 'PAUSED';
      statusLabel = 'Pausada';
      statusNote  = acc.overrideNote ?? null;
    }

    let totalSpend = 0, totalMsgs = 0, totalImpr = 0, totalClicks = 0;

    for (const row of rows) {
      const spend  = parseFloat(row.spend ?? '0');
      const msgs   = extractMessages(row.actions);
      const impr   = parseInt(row.impressions ?? '0');
      const clicks = parseInt(row.clicks ?? '0');

      totalSpend  += spend;
      totalMsgs   += msgs;
      totalImpr   += impr;
      totalClicks += clicks;

      for (const [brand, { ids, campaignFilter }] of Object.entries(BRAND_ACCOUNTS)) {
        if (!ids.some(id => shortId.startsWith(id))) continue;
        if (!campaignFilter(row.campaign_name ?? '')) continue;

        if (!byBrandPeriod[brand]) byBrandPeriod[brand] = { spend:0, msgs:0, impr:0, clicks:0 };
        byBrandPeriod[brand].spend  += spend;
        byBrandPeriod[brand].msgs   += msgs;
        byBrandPeriod[brand].impr   += impr;
        byBrandPeriod[brand].clicks += clicks;

        const adName = (row.ad_name ?? '').trim();
        if (adName) {
          if (!byExcursion[adName]) byExcursion[adName] = { msgs:0, spend:0, brand, accounts:{} };
          byExcursion[adName].msgs  += msgs;
          byExcursion[adName].spend += spend;
          if (!byExcursion[adName].accounts[acc.name]) {
            byExcursion[adName].accounts[acc.name] = { msgs:0, spend:0, color: acc.color };
          }
          byExcursion[adName].accounts[acc.name].msgs  += msgs;
          byExcursion[adName].accounts[acc.name].spend += spend;
        }

        const campName = (row.campaign_name ?? '').trim();
        if (campName) {
          if (!byCampaigns[campName]) byCampaigns[campName] = { msgs:0, spend:0, brand, accounts:{} };
          byCampaigns[campName].msgs  += msgs;
          byCampaigns[campName].spend += spend;
          if (!byCampaigns[campName].accounts[acc.name]) {
            byCampaigns[campName].accounts[acc.name] = { msgs:0, spend:0, color: acc.color };
          }
          byCampaigns[campName].accounts[acc.name].msgs  += msgs;
          byCampaigns[campName].accounts[acc.name].spend += spend;
        }
        break;
      }
    }

    const monthlyMsgs  = monthly.map(m => m.reduce((s, r) => s + extractMessages(r.actions), 0));
    const monthlySpend = monthly.map(m => m.reduce((s, r) => s + parseFloat(r.spend ?? '0'), 0));

    for (let m = 0; m < 12; m++) {
      for (const row of (monthly[m] ?? [])) {
        for (const [brand, { ids, campaignFilter }] of Object.entries(BRAND_ACCOUNTS)) {
          if (!ids.some(id => shortId.startsWith(id))) continue;
          if (!campaignFilter(row.campaign_name ?? '')) continue;
          if (!byBrandYear[brand]) byBrandYear[brand] = new Array(12).fill(0);
          byBrandYear[brand][m] += extractMessages(row.actions);
          break;
        }
      }
    }

    accList.push({
      id: shortId,
      name: acc.name,
      currency: cur,
      color: acc.color,
      status: statusCls,
      statusLabel,
      statusNote,
      spend: totalSpend,
      msgs: totalMsgs,
      impr: totalImpr,
      clicks: totalClicks,
      monthlyMsgs,
      monthlySpend,
    });
  }

  for (const res of accountResults) {
    if (res.status === 'rejected') continue;
    const { acc, accountInfo } = res.value;
    if (!accountInfo?.campaigns) continue;
    const shortId = acc.id.replace(/^act_/, '');
    const accEntry = accList.find(a => a.id === shortId);
    const accIsOk  = accEntry?.status === 'ACTIVE';

    for (const c of accountInfo.campaigns) {
      if (!c.name || !c.effective_status) continue;
      let derivedStatus = c.effective_status;
      if (!accIsOk && c.effective_status === 'ACTIVE') derivedStatus = 'ACCOUNT_ISSUE';
      if (!byCampaignStatus[c.name] || derivedStatus === 'ACTIVE') {
        byCampaignStatus[c.name] = derivedStatus;
      }
      if (c.objective) byCampaignObjective[c.name] = c.objective;
      if (!byCampaigns[c.name]) {
        const normName = c.name.replace(/^[^a-zA-Z0-9]+/, '').trim();
        let brand: string | null = null;
        for (const [brandName, { ids, campaignFilter }] of Object.entries(BRAND_ACCOUNTS)) {
          if (!ids.some(id => shortId.startsWith(id))) continue;
          if (!campaignFilter(normName)) continue;
          brand = brandName;
          break;
        }
        byCampaigns[c.name] = { msgs: 0, spend: 0, brand, accounts: {} };
      }
    }
  }

  return { accounts: accList, byExcursion, byBrandPeriod, byBrandYear, byCampaigns, byCampaignStatus, byCampaignObjective };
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
