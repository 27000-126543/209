import { create } from 'zustand';

export type UserRole = 'dispatcher' | 'operator' | 'admin' | 'viewer';

interface AppState {
  currentUser: { name: string; role: UserRole };
  sidebarCollapsed: boolean;
  activeAlarms: number;
  selectedReservoir: string;
  toggleSidebar: () => void;
  setUser: (user: { name: string; role: UserRole }) => void;
  setAlarmCount: (count: number) => void;
  setSelectedReservoir: (id: string) => void;
}

export const useAppStore = create<AppState>((set) => ({
  currentUser: { name: '张调度', role: 'dispatcher' },
  sidebarCollapsed: false,
  activeAlarms: 3,
  selectedReservoir: 'res-001',
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  setUser: (user) => set({ currentUser: user }),
  setAlarmCount: (count) => set({ activeAlarms: count }),
  setSelectedReservoir: (id) => set({ selectedReservoir: id }),
}));
