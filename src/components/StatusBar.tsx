import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore, type UserRole } from '@/stores/appStore';
import { Clock, AlertTriangle, User, Bell, Settings } from 'lucide-react';

const roleLabels: Record<UserRole, string> = {
  dispatcher: '调度员',
  operator: '操作员',
  admin: '管理员',
  viewer: '观察员',
};

export default function StatusBar() {
  const navigate = useNavigate();
  const { currentUser, activeAlarms, setUser } = useAppStore();
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTime = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;

  return (
    <header className="h-12 flex items-center justify-between px-4 bg-panel/90 border-b border-cyan/10 backdrop-blur-sm">
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2 text-lightblue/60">
          <Clock size={14} />
          <span className="font-mono text-xs tracking-wider">{formatTime(time)}</span>
        </div>
        <div className="h-4 w-px bg-cyan/10" />
        <span className="font-orbitron text-cyan text-xs tracking-widest">
          水利枢纽综合调度与安全监控系统
        </span>
      </div>

      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate('/alarms')}
          className="relative flex items-center gap-1.5 px-2.5 py-1 rounded hover:bg-cyan/10 transition-colors"
        >
          <Bell size={14} className="text-lightblue/60" />
          {activeAlarms > 0 && (
            <span className="animate-alarm-pulse bg-red text-white text-[10px] font-mono rounded-full w-5 h-5 flex items-center justify-center">
              {activeAlarms}
            </span>
          )}
        </button>

        <button
          onClick={() => navigate('/monitoring')}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded hover:bg-cyan/10 transition-colors"
        >
          <AlertTriangle size={14} className="text-orange" />
          <span className="text-xs text-orange">预警中</span>
        </button>

        <div className="h-4 w-px bg-cyan/10" />

        <div className="flex items-center gap-2">
          <User size={14} className="text-cyan" />
          <select
            value={currentUser.role}
            onChange={(e) => setUser({ ...currentUser, role: e.target.value as UserRole })}
            className="text-xs bg-transparent border-none p-0 pr-1"
          >
            {Object.entries(roleLabels).map(([key, label]) => (
              <option key={key} value={key}>
                {currentUser.name} · {label}
              </option>
            ))}
          </select>
        </div>

        <button className="p-1.5 rounded hover:bg-cyan/10 text-lightblue/40 hover:text-cyan transition-colors">
          <Settings size={14} />
        </button>
      </div>
    </header>
  );
}
