import { create } from 'zustand';
import type { AppView, LoadedData, PeriodKey, SortDir, SortKey, StatusFilter } from '@/types';

interface AppState {
  period: PeriodKey;
  view: AppView;
  sortKey: SortKey;
  sortDir: SortDir;
  drawer: string | null;
  campBrandFilter: string;
  campStatusFilter: StatusFilter;
  campSearch: string;
  isLoading: boolean;
  data: LoadedData | null;

  setPeriod: (p: PeriodKey) => void;
  setView: (v: AppView) => void;
  toggleSort: (key: SortKey) => void;
  openDrawer: (brand: string) => void;
  closeDrawer: () => void;
  setCampBrandFilter: (f: string) => void;
  setCampStatusFilter: (f: StatusFilter) => void;
  setCampSearch: (q: string) => void;
  setLoading: (v: boolean) => void;
  setData: (d: LoadedData) => void;
}

export const useStore = create<AppState>((set, get) => ({
  period: 'month',
  view: 'dashboard',
  sortKey: 'mensajes',
  sortDir: 'desc',
  drawer: null,
  campBrandFilter: 'all',
  campStatusFilter: 'active',
  campSearch: '',
  isLoading: false,
  data: null,

  setPeriod: (period) => set({ period }),
  setView:   (view) => set({ view }),

  toggleSort: (key) => {
    const { sortKey, sortDir } = get();
    if (sortKey === key) {
      set({ sortDir: sortDir === 'desc' ? 'asc' : 'desc' });
    } else {
      set({ sortKey: key, sortDir: 'desc' });
    }
  },

  openDrawer:  (brand) => set({ drawer: brand }),
  closeDrawer: () => set({ drawer: null }),

  setCampBrandFilter:  (campBrandFilter) => set({ campBrandFilter }),
  setCampStatusFilter: (campStatusFilter) => set({ campStatusFilter }),
  setCampSearch:       (campSearch) => set({ campSearch }),

  setLoading: (isLoading) => set({ isLoading }),
  setData:    (data) => set({ data }),
}));
