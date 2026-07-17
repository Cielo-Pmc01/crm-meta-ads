import type { Period } from '@/types';

export const MESES = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'] as const;

export const TABLE_ROWS_INIT = 8;

export const BRAND_COLORS: Record<string, string> = {
  'Centro de Reservas':     '#c2f74b',
  'Turismo Bariloche':      '#2fe6b0',
  'Adventure Center':       '#ff8a4c',
  'Passeios Bariloche':     '#5b9dff',
  'Bariloche Excursiones':  '#b388ff',
  'TB Brasil':              '#ffd166',
  'Turismo Patagonia':      '#ff6b5e',
  'Patagonia Booking':      '#4ade80',
  'Rafting Adventure':      '#38bdf8',
  'Rafting Bariloche':      '#22d3ee',
  'Rafting Villegas':       '#2dd4bf',
  'Rafting Patagonia':      '#34d399',
  'Rafting Valle del Manso':'#818cf8',
  'Rafting Limay':          '#a78bfa',
  'Cabalgatas Bariloche':   '#f472b6',
  'Tur Central':            '#e9c46a',
};

export const BRAND_CODES: Record<string, string> = {
  'Centro de Reservas':     'CDR',
  'Turismo Bariloche':      'TB',
  'Adventure Center':       'ADV',
  'Passeios Bariloche':     'PAS',
  'Bariloche Excursiones':  'BE',
  'TB Brasil':              'TB BR',
  'Turismo Patagonia':      'TP',
  'Patagonia Booking':      'PB',
  'Rafting Adventure':      'RA',
  'Rafting Bariloche':      'RB',
  'Rafting Villegas':       'RV',
  'Rafting Patagonia':      'RP',
  'Rafting Valle del Manso':'RVDM',
  'Rafting Limay':          'RL',
  'Cabalgatas Bariloche':   'CB',
  'Tur Central':            'TC',
};

export const MESSAGES_OBJECTIVES = new Set([
  'MESSAGES',
  'OUTCOME_ENGAGEMENT',
  'OUTCOME_LEADS',
]);

export const PERIODS: Period[] = [
  {
    key: 'today',
    label: 'Hoy',
    since: () => new Date().toISOString().slice(0, 10),
    until: () => new Date().toISOString().slice(0, 10),
  },
  {
    key: 'week',
    label: '7 días',
    since: () => { const d = new Date(); d.setDate(d.getDate() - 6); return d.toISOString().slice(0, 10); },
    until: () => new Date().toISOString().slice(0, 10),
  },
  {
    key: 'month',
    label: 'Este mes',
    since: () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-01`; },
    until: () => new Date().toISOString().slice(0, 10),
  },
  {
    key: 'ytd',
    label: 'Este año',
    since: () => `${new Date().getFullYear()}-01-01`,
    until: () => new Date().toISOString().slice(0, 10),
  },
];
