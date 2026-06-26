import { API_BASE, BRAND_ACCOUNTS, BY_EXCURSION, BY_BRAND_YEAR, BY_BRAND_PERIOD, ACCOUNTS_FALLBACK, setAccounts, PERIODS, ACC_BUDGETS } from './constants.js';

export let isRefreshing = false;

function getConfig() {
  return window.META_CONFIG;
}

function extractMessages(actions) {
  if (!Array.isArray(actions)) return 0;
  const PRIORITY = [
    'onsite_conversion.messaging_conversation_started_7d',
    'onsite_conversion.total_messaging_connection',
    'onsite_conversion.messaging_first_reply',
    'whatsapp_message',
  ];
  for (const t of PRIORITY) {
    const a = actions.find(a => a.action_type === t);
    if (a && parseInt(a.value || 0) > 0) return parseInt(a.value);
  }
  return 0;
}

async function fetchInsights(accId, token, since, until) {
  const fields = 'campaign_name,spend,impressions,clicks,actions,action_values';
  const url = `${API_BASE}/${getConfig().API_VERSION}/act_${accId}/insights`
    + `?fields=${fields}&time_range={"since":"${since}","until":"${until}"}`
    + `&level=campaign&limit=500&access_token=${token}`;
  const r = await fetch(url);
  const j = await r.json();
  if (j.error) throw new Error(`[${accId}] ${j.error.message}`);
  return j.data || [];
}

async function fetchMonthly(accId, token) {
  const now = new Date();
  const year = now.getFullYear();
  const results = [];
  for (let m = 0; m < 12; m++) {
    const since = `${year}-${String(m+1).padStart(2,'0')}-01`;
    const lastDay = new Date(year, m+1, 0).getDate();
    const until = `${year}-${String(m+1).padStart(2,'0')}-${String(lastDay).padStart(2,'0')}`;
    results.push(fetchInsights(accId, token, since, until).catch(() => []));
  }
  return Promise.all(results);
}

export async function loadAll(period) {
  const cfg = getConfig();
  if (!cfg) throw new Error('config.js no cargado');

  const p = PERIODS.find(x => x.key === period) || PERIODS[2];
  const since = p.since();
  const until = p.until();

  const accsCfg = cfg.accounts;

  // Reset acumuladores
  Object.keys(BY_EXCURSION).forEach(k => delete BY_EXCURSION[k]);
  Object.keys(BY_BRAND_YEAR).forEach(k => delete BY_BRAND_YEAR[k]);
  Object.keys(BY_BRAND_PERIOD).forEach(k => delete BY_BRAND_PERIOD[k]);

  const accountResults = await Promise.allSettled(
    accsCfg.map(async (acc) => {
      const token = cfg.tokens[acc.tokenKey];
      const [rows, monthly] = await Promise.all([
        fetchInsights(acc.id.replace(/^act_/,''), token, since, until),
        fetchMonthly(acc.id.replace(/^act_/,''), token),
      ]);
      return { acc, rows, monthly };
    })
  );

  const accList = [];

  for (const res of accountResults) {
    if (res.status === 'rejected') {
      console.warn('Cuenta fallida:', res.reason);
      continue;
    }
    const { acc, rows, monthly } = res.value;
    const shortId = acc.id.replace(/^act_/,'');
    const cur = acc.currency || ACC_BUDGETS[shortId] || 'ARS';

    let totalSpend = 0;
    let totalMsgs = 0;
    let totalImpr = 0;
    let totalClicks = 0;

    for (const row of rows) {
      const spend = parseFloat(row.spend || 0);
      const msgs = extractMessages(row.actions);
      const impr = parseInt(row.impressions || 0);
      const clicks = parseInt(row.clicks || 0);

      totalSpend += spend;
      totalMsgs += msgs;
      totalImpr += impr;
      totalClicks += clicks;

      // Asignar a marca
      for (const [brand, { ids, campaignFilter }] of Object.entries(BRAND_ACCOUNTS)) {
        if (!ids.includes(shortId)) continue;
        if (campaignFilter && !campaignFilter(row.campaign_name || '')) continue;

        if (!BY_BRAND_PERIOD[brand]) BY_BRAND_PERIOD[brand] = { spend:0, msgs:0, impr:0, clicks:0 };
        BY_BRAND_PERIOD[brand].spend += spend;
        BY_BRAND_PERIOD[brand].msgs += msgs;
        BY_BRAND_PERIOD[brand].impr += impr;
        BY_BRAND_PERIOD[brand].clicks += clicks;

        // Excursion parsing (from campaign name suffix after last " - ")
        const parts = (row.campaign_name || '').split(' - ');
        if (parts.length > 1) {
          const exc = parts[parts.length - 1].trim();
          if (!BY_EXCURSION[exc]) BY_EXCURSION[exc] = { msgs:0, spend:0, brand };
          BY_EXCURSION[exc].msgs += msgs;
          BY_EXCURSION[exc].spend += spend;
        }
        break;
      }
    }

    // Monthly per-account for chart (month index → mensajes)
    const monthlyMsgs = monthly.map(monthRows =>
      monthRows.reduce((s, r) => s + extractMessages(r.actions), 0)
    );
    const monthlySpend = monthly.map(monthRows =>
      monthRows.reduce((s, r) => s + parseFloat(r.spend || 0), 0)
    );

    // Aggregate yearly by brand
    for (let m = 0; m < 12; m++) {
      const mRows = monthly[m] || [];
      for (const row of mRows) {
        for (const [brand, { ids, campaignFilter }] of Object.entries(BRAND_ACCOUNTS)) {
          if (!ids.includes(shortId)) continue;
          if (campaignFilter && !campaignFilter(row.campaign_name || '')) continue;
          if (!BY_BRAND_YEAR[brand]) BY_BRAND_YEAR[brand] = new Array(12).fill(0);
          BY_BRAND_YEAR[brand][m] += extractMessages(row.actions);
          break;
        }
      }
    }

    const status = acc.overrideStatus || 'ACTIVE';

    accList.push({
      id: shortId,
      name: acc.name,
      currency: cur,
      color: acc.color,
      status,
      spend: totalSpend,
      msgs: totalMsgs,
      impr: totalImpr,
      clicks: totalClicks,
      monthlyMsgs,
      monthlySpend,
    });
  }

  setAccounts(accList);

  return {
    accounts: accList,
    byExcursion: BY_EXCURSION,
    byBrandPeriod: BY_BRAND_PERIOD,
    byBrandYear: BY_BRAND_YEAR,
  };
}
