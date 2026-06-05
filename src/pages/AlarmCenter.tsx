import { useState, useEffect } from 'react';
import { CheckCircle, Shield, AlertTriangle } from 'lucide-react';
import AlarmBadge from '@/components/AlarmBadge';

type AlarmLevel = 'red' | 'orange' | 'yellow';

interface Alarm {
  id: string;
  level: AlarmLevel;
  message: string;
  time: string;
  source: string;
  confirmed: boolean;
  handled: boolean;
  action?: string;
}

const mockAlarms: Alarm[] = [
  { id: 'a1', level: 'red', message: '上游水位超过警戒线 145.2m', time: '14:32:05', source: '水位站01', confirmed: false, handled: false },
  { id: 'a2', level: 'red', message: '大坝渗压计A3读数异常 0.82MPa', time: '12:58:43', source: '渗压计A3', confirmed: true, handled: false, action: '已通知检修部门现场检查' },
  { id: 'a3', level: 'orange', message: '3号机组轴承温度偏高 78.5°C', time: '14:28:11', source: '3号机组', confirmed: false, handled: false },
  { id: 'a4', level: 'orange', message: '2号闸门液压系统压力异常', time: '14:15:30', source: '2号闸门', confirmed: false, handled: false },
  { id: 'a5', level: 'orange', message: '1号闸门开度传感器通信中断', time: '13:30:05', source: '1号闸门', confirmed: true, handled: true },
  { id: 'a6', level: 'yellow', message: '降雨量持续增大 25mm/h', time: '13:55:22', source: '雨量站03', confirmed: true, handled: false },
  { id: 'a7', level: 'yellow', message: '下游河道水位上涨较快', time: '13:42:18', source: '水位站03', confirmed: true, handled: true },
  { id: 'a8', level: 'yellow', message: '库区风速达到6级', time: '12:40:11', source: '气象站', confirmed: true, handled: true },
];

const levelFilter: { level: AlarmLevel | 'all'; label: string }[] = [
  { level: 'all', label: '全部' },
  { level: 'red', label: '紧急' },
  { level: 'orange', label: '重要' },
  { level: 'yellow', label: '一般' },
];

export default function AlarmCenter() {
  const [loading, setLoading] = useState(true);
  const [alarms, setAlarms] = useState<Alarm[]>(mockAlarms);
  const [filter, setFilter] = useState<AlarmLevel | 'all'>('all');
  const [actionDialog, setActionDialog] = useState<string | null>(null);
  const [actionText, setActionText] = useState('');

  useEffect(() => {
    fetch('/api/monitoring/alarms')
      .then((r) => r.json())
      .then((d) => {
        if (d?.success && d?.data) {
          const mapped = d.data.map((a: any) => ({
            id: a.id,
            level: a.level,
            message: a.message,
            time: new Date(a.createdAt).toLocaleTimeString('zh-CN', { hour12: false }),
            source: a.stationName || '未知来源',
            confirmed: a.status === 'confirmed' || a.status === 'resolved',
            handled: a.status === 'resolved',
            action: a.emergencyAction ? `应急联动: ${a.emergencyAction === 'auto_gate_lift' ? '自动提升闸门' : a.emergencyAction}` : undefined,
          }));
          if (mapped.length > 0) setAlarms(mapped);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = alarms.filter((a) => filter === 'all' || a.level === filter);

  const handleConfirm = (id: string) => {
    setAlarms((prev) => prev.map((a) => a.id === id ? { ...a, confirmed: true } : a));
    fetch(`/api/monitoring/alarms/${id}/confirm`, { method: 'PUT' }).catch(() => {});
  };

  const handleAction = () => {
    if (actionDialog && actionText) {
      setAlarms((prev) => prev.map((a) => a.id === actionDialog ? { ...a, handled: true, action: actionText } : a));
      fetch(`/api/monitoring/alarms/${actionDialog}/resolve`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: actionText }) }).catch(() => {});
      setActionDialog(null);
      setActionText('');
    }
  };

  const stats = {
    total: alarms.length,
    red: alarms.filter((a) => a.level === 'red').length,
    orange: alarms.filter((a) => a.level === 'orange').length,
    yellow: alarms.filter((a) => a.level === 'yellow').length,
    unconfirmed: alarms.filter((a) => !a.confirmed).length,
    unhandled: alarms.filter((a) => !a.handled).length,
  };

  if (loading) return <div className="h-full flex items-center justify-center text-lightblue/30">加载中...</div>;

  return (
    <div className="h-full flex flex-col gap-4 animate-fade-in-up">
      <div className="flex items-center justify-between">
        <h2 className="font-orbitron text-cyan text-sm tracking-wider">报警中心</h2>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-6 gap-2">
        <div className="panel p-3 text-center"><div className="text-[10px] text-lightblue/40">总报警</div><div className="font-mono text-xl text-cyan">{stats.total}</div></div>
        <div className="panel p-3 text-center"><div className="text-[10px] text-lightblue/40">紧急</div><div className="font-mono text-xl text-red">{stats.red}</div></div>
        <div className="panel p-3 text-center"><div className="text-[10px] text-lightblue/40">重要</div><div className="font-mono text-xl text-orange">{stats.orange}</div></div>
        <div className="panel p-3 text-center"><div className="text-[10px] text-lightblue/40">一般</div><div className="font-mono text-xl text-yellow-500">{stats.yellow}</div></div>
        <div className="panel p-3 text-center"><div className="text-[10px] text-lightblue/40">未确认</div><div className="font-mono text-xl text-orange">{stats.unconfirmed}</div></div>
        <div className="panel p-3 text-center"><div className="text-[10px] text-lightblue/40">未处置</div><div className="font-mono text-xl text-red">{stats.unhandled}</div></div>
      </div>

      {/* Filter */}
      <div className="flex gap-2">
        {levelFilter.map((f) => (
          <button key={f.level} onClick={() => setFilter(f.level)} className={`px-3 py-1 rounded text-xs transition-colors ${filter === f.level ? 'bg-cyan/15 text-cyan border border-cyan/30' : 'text-lightblue/40 border border-transparent'}`}>
            {f.label}
          </button>
        ))}
      </div>

      {/* Alarm list */}
      <div className="flex-1 space-y-2 overflow-y-auto">
        {filtered.map((alarm) => (
          <div
            key={alarm.id}
            className={`panel p-3 ${
              alarm.level === 'red' ? 'border-red/20' : alarm.level === 'orange' ? 'border-orange/20' : 'border-yellow-500/20'
            } ${!alarm.confirmed && alarm.level === 'red' ? 'animate-alarm-pulse' : ''}`}
          >
            <div className="flex items-start justify-between mb-1.5">
              <div className="flex items-center gap-2">
                <AlarmBadge level={alarm.level} pulse={!alarm.confirmed && alarm.level === 'red'} />
                <span className="text-sm text-lightblue/80">{alarm.message}</span>
              </div>
              <span className="font-mono text-[10px] text-lightblue/30 shrink-0 ml-3">{alarm.time}</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3 text-[10px] text-lightblue/40">
                <span>来源: {alarm.source}</span>
                {alarm.confirmed && <span className="flex items-center gap-0.5 text-green"><CheckCircle size={10} />已确认</span>}
                {alarm.handled && <span className="flex items-center gap-0.5 text-cyan"><Shield size={10} />已处置</span>}
              </div>
              <div className="flex gap-2">
                {!alarm.confirmed && (
                  <button onClick={() => handleConfirm(alarm.id)} className="text-[10px] text-cyan hover:underline px-2 py-0.5 rounded bg-cyan/10">确认</button>
                )}
                {!alarm.handled && alarm.confirmed && (
                  <button onClick={() => setActionDialog(alarm.id)} className="text-[10px] text-orange hover:underline px-2 py-0.5 rounded bg-orange/10">处置</button>
                )}
              </div>
            </div>
            {alarm.action && (
              <div className="mt-2 p-1.5 bg-navy rounded text-[10px] text-lightblue/50 flex items-center gap-1">
                <AlertTriangle size={10} className="text-orange shrink-0" />{alarm.action}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Action dialog */}
      {actionDialog && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50" onClick={() => setActionDialog(null)}>
          <div className="panel p-5 w-[400px] animate-fade-in-up" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-sm text-cyan font-orbitron mb-3">处置报警</h3>
            <textarea value={actionText} onChange={(e) => setActionText(e.target.value)} placeholder="输入处置措施..." rows={4} className="w-full text-xs" />
            <div className="flex justify-end gap-2 mt-3">
              <button onClick={() => setActionDialog(null)} className="btn-danger text-xs">取消</button>
              <button onClick={handleAction} className="btn-primary text-xs">提交</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
