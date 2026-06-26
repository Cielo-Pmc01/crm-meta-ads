export const API_BASE = 'https://graph.facebook.com';

export const MESES = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
export const MESES_IDX = { Ene:0,Feb:1,Mar:2,Abr:3,May:4,Jun:5,Jul:6,Ago:7,Sep:8,Oct:9,Nov:10,Dic:11 };

export const TABLE_ROWS_INIT = 8;

export const BRAND_COLORS = {
  'Centro de Reservas':'#c2f74b',
  'Turismo Bariloche':'#2fe6b0',
  'Adventure Center':'#ff8a4c',
  'Passeios Bariloche':'#5b9dff',
  'Bariloche Excursiones':'#b388ff',
  'General':'#7c827c',
  'TB Brasil':'#ffd166',
  'Turismo Patagonia':'#ff6b5e',
  'Patagonia Booking':'#4ade80',
  'Rafting':'#60a5fa',
  'Cabalgatas':'#f472b6',
  'Tur Central':'#e9c46a',
};

export const BRAND_CODES = {
  'Centro de Reservas':'CDR',
  'Turismo Bariloche':'TB',
  'Adventure Center':'ADV',
  'Passeios Bariloche':'PAS',
  'Bariloche Excursiones':'BE',
  'General':'GEN',
  'TB Brasil':'TB BR',
  'Turismo Patagonia':'TP',
  'Patagonia Booking':'PB',
  'Rafting':'RAF',
  'Cabalgatas':'CAB',
  'Tur Central':'TC',
};

export const ACC_BUDGETS = {
  '585100':'ARS',
  '946831':'ARS',
  '681859':'BRL',
  '488232':'ARS',
};

export const BRAND_ACCOUNTS = {
  'Centro de Reservas':    { ids:['585100'], campaignFilter:n=>/^cdr[\s\-_]/i.test(n) },
  'Turismo Bariloche':     { ids:['585100'], campaignFilter:n=>/^tb[\s\-_]/i.test(n) },
  'Adventure Center':      { ids:['585100'], campaignFilter:n=>/^advc?[\s\-_]/i.test(n) },
  'Passeios Bariloche':    { ids:['681859'], campaignFilter:n=>/passei/i.test(n) },
  'Bariloche Excursiones': { ids:['585100'], campaignFilter:n=>/^be[\s\-_]/i.test(n) },
  'General':               { ids:['585100'], campaignFilter:n=>/^general[\s\-_]/i.test(n) },
  'TB Brasil':             { ids:['681859'], campaignFilter:n=>/^tb[\s\-_]/i.test(n) },
  'Turismo Patagonia':     { ids:['585100','946831'], campaignFilter:n=>/^tp[\s\-_]/i.test(n) },
  'Patagonia Booking':     { ids:['585100','946831','681859'], campaignFilter:n=>/^pb[\s\-_]/i.test(n) },
  'Rafting':               { ids:['488232'] },
  'Cabalgatas':            { ids:['585100'], campaignFilter:n=>/^cab[\s\-_]/i.test(n) },
  'Tur Central':           { ids:['585100','946831'], campaignFilter:n=>/^tc[\s\-_]/i.test(n) },
};

// Agregados dinámicamente por api.js al cargar datos
export const BY_EXCURSION = {};
export const BY_BRAND_YEAR = {};
export const BY_BRAND_PERIOD = {};
export const ACCOUNTS_FALLBACK = [];

export let ACCOUNTS = [];
export function setAccounts(arr) { ACCOUNTS = arr; }

export const PERIODS = [
  { key:'today',  label:'Hoy',       since:()=>{ const d=new Date(); return d.toISOString().slice(0,10); }, until:()=>{ const d=new Date(); return d.toISOString().slice(0,10); } },
  { key:'week',   label:'7 días',    since:()=>{ const d=new Date(); d.setDate(d.getDate()-6); return d.toISOString().slice(0,10); }, until:()=>new Date().toISOString().slice(0,10) },
  { key:'month',  label:'Este mes',  since:()=>{ const d=new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-01`; }, until:()=>new Date().toISOString().slice(0,10) },
  { key:'ytd',    label:'Este año',  since:()=>{ const d=new Date(); return `${d.getFullYear()}-01-01`; }, until:()=>new Date().toISOString().slice(0,10) },
];
