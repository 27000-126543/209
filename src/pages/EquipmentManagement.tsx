import { useState, useEffect } from 'react';
import { Search, X, Wrench, DoorOpen, Factory, Ship } from 'lucide-react';
import StatusBadge from '@/components/StatusBadge';

type EquipType = '闸门' | '发电机组' | '船闸';

interface Equipment {
  id: string;
  name: string;
  type: EquipType;
  model: string;
  status: 'running' | 'stopped' | 'maintenance' | 'fault';
  runningHours: number;
  totalHours: number;
  params: Record<string, string | number>;
  lastMaintenance: string;
}

const mockEquipment: Equipment[] = [
  { id: 'e1', name: '1号泄洪闸门', type: '闸门', model: 'PHZ-8×6', status: 'running', runningHours: 4380, totalHours: 8760, params: { '孔口宽度': '8m', '门高': '6m', '设计水头': '20m', '启闭机型': 'QPK2×800' }, lastMaintenance: '2025-03-15' },
  { id: 'e2', name: '2号泄洪闸门', type: '闸门', model: 'PHZ-8×6', status: 'running', runningHours: 4380, totalHours: 8760, params: { '孔口宽度': '8m', '门高': '6m', '设计水头': '20m', '启闭机型': 'QPK2×800' }, lastMaintenance: '2025-03-15' },
  { id: 'e3', name: '3号泄洪闸门', type: '闸门', model: 'PHZ-8×6', status: 'running', runningHours: 4380, totalHours: 8760, params: { '孔口宽度': '8m', '门高': '6m', '设计水头': '20m', '启闭机型': 'QPK2×800' }, lastMaintenance: '2025-02-20' },
  { id: 'e4', name: '4号泄洪闸门', type: '闸门', model: 'PHZ-8×6', status: 'stopped', runningHours: 4380, totalHours: 8760, params: { '孔口宽度': '8m', '门高': '6m', '设计水头': '20m', '启闭机型': 'QPK2×800' }, lastMaintenance: '2025-01-10' },
  { id: 'e5', name: '1号水轮发电机组', type: '发电机组', model: 'ZZ560-LH-500', status: 'running', runningHours: 6520, totalHours: 8760, params: { '额定功率': '60MW', '额定转速': '100r/min', '水头范围': '15-35m', '发电机型号': 'SF60-60/8500' }, lastMaintenance: '2025-04-01' },
  { id: 'e6', name: '2号水轮发电机组', type: '发电机组', model: 'ZZ560-LH-500', status: 'running', runningHours: 6520, totalHours: 8760, params: { '额定功率': '60MW', '额定转速': '100r/min', '水头范围': '15-35m', '发电机型号': 'SF60-60/8500' }, lastMaintenance: '2025-04-01' },
  { id: 'e7', name: '3号水轮发电机组', type: '发电机组', model: 'ZZ560-LH-500', status: 'fault', runningHours: 3200, totalHours: 8760, params: { '额定功率': '60MW', '额定转速': '100r/min', '水头范围': '15-35m', '发电机型号': 'SF60-60/8500' }, lastMaintenance: '2025-01-20' },
  { id: 'e8', name: '4号水轮发电机组', type: '发电机组', model: 'ZZ560-LH-500', status: 'maintenance', runningHours: 5800, totalHours: 8760, params: { '额定功率': '60MW', '额定转速': '100r/min', '水头范围': '15-35m', '发电机型号': 'SF60-60/8500' }, lastMaintenance: '2025-05-10' },
  { id: 'e9', name: '一线船闸', type: '船闸', model: 'CZ-12×160', status: 'running', runningHours: 4380, totalHours: 8760, params: { '闸室长度': '160m', '闸室宽度': '12m', '门槛水深': '3.0m', '设计通航吨位': '1000t' }, lastMaintenance: '2025-02-28' },
];

const typeIcons: Record<EquipType, React.ElementType> = {
  '闸门': DoorOpen,
  '发电机组': Factory,
  '船闸': Ship,
};

export default function EquipmentManagement() {
  const [loading, setLoading] = useState(true);
  const [equipment, setEquipment] = useState<Equipment[]>(mockEquipment);
  const [tab, setTab] = useState<EquipType | '全部'>('全部');
  const [search, setSearch] = useState('');
  const [drawerId, setDrawerId] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/equipment')
      .then((r) => r.json())
      .then((d) => { if (d?.length) setEquipment(d); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = equipment.filter((e) => {
    if (tab !== '全部' && e.type !== tab) return false;
    if (search && !e.name.includes(search) && !e.model.includes(search)) return false;
    return true;
  });

  const drawerItem = equipment.find((e) => e.id === drawerId);

  if (loading) return <div className="h-full flex items-center justify-center text-lightblue/30">加载中...</div>;

  return (
    <div className="h-full flex flex-col gap-4 animate-fade-in-up">
      <div className="flex items-center justify-between">
        <h2 className="font-orbitron text-cyan text-sm tracking-wider">设备管理</h2>
      </div>

      <div className="flex items-center gap-3">
        <div className="flex gap-1">
          {(['全部', '闸门', '发电机组', '船闸'] as const).map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs transition-colors ${tab === t ? 'bg-cyan/15 text-cyan border border-cyan/30' : 'text-lightblue/50 hover:text-lightblue/70 border border-transparent'}`}>
              {t !== '全部' && (() => { const Ic = typeIcons[t]; return <Ic size={12} />; })()}
              {t}
            </button>
          ))}
        </div>
        <div className="flex-1 relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-lightblue/30" />
          <input type="text" placeholder="搜索设备..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full pl-8 text-xs" />
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-cyan/10">
              <th className="text-left py-2 px-3 text-lightblue/40 font-normal">设备名称</th>
              <th className="text-left py-2 px-3 text-lightblue/40 font-normal">类型</th>
              <th className="text-left py-2 px-3 text-lightblue/40 font-normal">型号</th>
              <th className="text-left py-2 px-3 text-lightblue/40 font-normal">状态</th>
              <th className="text-left py-2 px-3 text-lightblue/40 font-normal">运行时长</th>
              <th className="text-left py-2 px-3 text-lightblue/40 font-normal">上次维护</th>
              <th className="text-right py-2 px-3 text-lightblue/40 font-normal">操作</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((eq) => {
              const Icon = typeIcons[eq.type];
              const hoursPercent = (eq.runningHours / eq.totalHours) * 100;
              return (
                <tr key={eq.id} className="border-b border-cyan/5 hover:bg-cyan/5 transition-colors">
                  <td className="py-2.5 px-3 text-lightblue/80"><Icon size={12} className="inline mr-1.5 text-cyan/60" />{eq.name}</td>
                  <td className="py-2.5 px-3 text-lightblue/50">{eq.type}</td>
                  <td className="py-2.5 px-3 font-mono text-lightblue/60 text-[10px]">{eq.model}</td>
                  <td className="py-2.5 px-3"><StatusBadge status={eq.status} size="sm" /></td>
                  <td className="py-2.5 px-3">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-1.5 rounded-full bg-cyan/10 overflow-hidden max-w-[80px]">
                        <div className={`h-full rounded-full ${hoursPercent > 75 ? 'bg-orange' : 'bg-cyan'}`} style={{ width: `${hoursPercent}%` }} />
                      </div>
                      <span className="font-mono text-[10px] text-lightblue/50">{eq.runningHours}h</span>
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-lightblue/50">{eq.lastMaintenance}</td>
                  <td className="py-2.5 px-3 text-right">
                    <button onClick={() => setDrawerId(eq.id)} className="text-cyan hover:text-cyan/80"><Wrench size={13} /></button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Detail drawer */}
      {drawerItem && (
        <div className="fixed inset-0 z-50 flex justify-end" onClick={() => setDrawerId(null)}>
          <div className="absolute inset-0 bg-black/40" />
          <div className="relative w-[380px] h-full bg-panel border-l border-cyan/10 overflow-y-auto animate-fade-in-up" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between p-4 border-b border-cyan/10">
              <h3 className="text-sm text-cyan font-orbitron">{drawerItem.name}</h3>
              <button onClick={() => setDrawerId(null)} className="text-lightblue/40 hover:text-lightblue"><X size={16} /></button>
            </div>
            <div className="p-4 space-y-4">
              <div className="flex items-center gap-2">
                <StatusBadge status={drawerItem.status} size="md" />
                <span className="text-xs text-lightblue/50">{drawerItem.type}</span>
              </div>
              <div>
                <div className="text-[10px] text-lightblue/40 mb-2">运行时长进度</div>
                <div className="h-3 rounded-full bg-navy overflow-hidden border border-cyan/10">
                  <div className="h-full rounded-full bg-gradient-to-r from-cyan to-green" style={{ width: `${(drawerItem.runningHours / drawerItem.totalHours) * 100}%` }} />
                </div>
                <div className="flex justify-between mt-1 text-[9px] text-lightblue/30">
                  <span>{drawerItem.runningHours}h</span>
                  <span>{drawerItem.totalHours}h</span>
                </div>
              </div>
              <div>
                <div className="text-[10px] text-lightblue/40 mb-2">技术参数</div>
                <div className="space-y-1.5">
                  {Object.entries(drawerItem.params).map(([key, val]) => (
                    <div key={key} className="flex justify-between text-xs">
                      <span className="text-lightblue/50">{key}</span>
                      <span className="font-mono text-lightblue/80">{val}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-lightblue/50">上次维护</span>
                <span className="text-lightblue/80">{drawerItem.lastMaintenance}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
