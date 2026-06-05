import { useState, useEffect } from 'react';
import { Plus, Search, MapPin, Edit, Trash2, X } from 'lucide-react';

interface Station {
  id: string;
  name: string;
  type: '水文站' | '雨量站';
  location: string;
  longitude: number;
  latitude: number;
  thresholds: { low: number; high: number; danger: number };
  status: 'online' | 'offline';
}

const mockStations: Station[] = [
  { id: 's1', name: '上游水文站', type: '水文站', location: '大坝上游2km', longitude: 112.35, latitude: 30.52, thresholds: { low: 130, high: 144, danger: 146 }, status: 'online' },
  { id: 's2', name: '下游水文站', type: '水文站', location: '大坝下游5km', longitude: 112.38, latitude: 30.48, thresholds: { low: 25, high: 38, danger: 42 }, status: 'online' },
  { id: 's3', name: '库区雨量站01', type: '雨量站', location: '库区北岸', longitude: 112.33, latitude: 30.54, thresholds: { low: 0, high: 20, danger: 35 }, status: 'online' },
  { id: 's4', name: '库区雨量站02', type: '雨量站', location: '库区南岸', longitude: 112.36, latitude: 30.50, thresholds: { low: 0, high: 20, danger: 35 }, status: 'offline' },
  { id: 's5', name: '入库水文站', type: '水文站', location: '入库口', longitude: 112.30, latitude: 30.55, thresholds: { low: 200, high: 1200, danger: 1500 }, status: 'online' },
  { id: 's6', name: '流域雨量站03', type: '雨量站', location: '上游流域', longitude: 112.25, latitude: 30.58, thresholds: { low: 0, high: 15, danger: 30 }, status: 'online' },
];

type TabType = '全部' | '水文站' | '雨量站';

export default function StationManagement() {
  const [loading, setLoading] = useState(true);
  const [stations, setStations] = useState<Station[]>(mockStations);
  const [tab, setTab] = useState<TabType>('全部');
  const [search, setSearch] = useState('');
  const [showDialog, setShowDialog] = useState(false);
  const [editingStation, setEditingStation] = useState<Station | null>(null);

  useEffect(() => {
    fetch('/api/stations')
      .then((r) => r.json())
      .then((d) => { if (d?.length) setStations(d); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = stations.filter((s) => {
    if (tab !== '全部' && s.type !== tab) return false;
    if (search && !s.name.includes(search) && !s.location.includes(search)) return false;
    return true;
  });

  const handleSave = () => {
    if (editingStation) {
      const idx = stations.findIndex((s) => s.id === editingStation.id);
      if (idx >= 0) {
        const updated = [...stations];
        updated[idx] = editingStation;
        setStations(updated);
        fetch('/api/stations/' + editingStation.id, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(editingStation) }).catch(() => {});
      } else {
        setStations([...stations, { ...editingStation, id: 's' + Date.now() }]);
        fetch('/api/stations', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(editingStation) }).catch(() => {});
      }
    }
    setShowDialog(false);
    setEditingStation(null);
  };

  const handleDelete = (id: string) => {
    setStations(stations.filter((s) => s.id !== id));
    fetch('/api/stations/' + id, { method: 'DELETE' }).catch(() => {});
  };

  if (loading) return <div className="h-full flex items-center justify-center text-lightblue/30">加载中...</div>;

  return (
    <div className="h-full flex flex-col gap-4 animate-fade-in-up">
      <div className="flex items-center justify-between">
        <h2 className="font-orbitron text-cyan text-sm tracking-wider">测站管理</h2>
        <button onClick={() => { setEditingStation({ id: '', name: '', type: '水文站', location: '', longitude: 0, latitude: 0, thresholds: { low: 0, high: 100, danger: 150 }, status: 'online' }); setShowDialog(true); }} className="btn-primary flex items-center gap-1.5 text-xs">
          <Plus size={13} />新增测站
        </button>
      </div>

      <div className="flex items-center gap-3">
        <div className="flex gap-1">
          {(['全部', '水文站', '雨量站'] as TabType[]).map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`px-3 py-1 rounded text-xs transition-colors ${tab === t ? 'bg-cyan/15 text-cyan border border-cyan/30' : 'text-lightblue/50 hover:text-lightblue/70 border border-transparent'}`}>{t}</button>
          ))}
        </div>
        <div className="flex-1 relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-lightblue/30" />
          <input type="text" placeholder="搜索测站..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full pl-8 text-xs" />
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-cyan/10">
              <th className="text-left py-2 px-3 text-lightblue/40 font-normal">测站名称</th>
              <th className="text-left py-2 px-3 text-lightblue/40 font-normal">类型</th>
              <th className="text-left py-2 px-3 text-lightblue/40 font-normal">位置</th>
              <th className="text-left py-2 px-3 text-lightblue/40 font-normal">阈值(低/高/危)</th>
              <th className="text-left py-2 px-3 text-lightblue/40 font-normal">状态</th>
              <th className="text-right py-2 px-3 text-lightblue/40 font-normal">操作</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((s) => (
              <tr key={s.id} className="border-b border-cyan/5 hover:bg-cyan/5 transition-colors">
                <td className="py-2.5 px-3 text-lightblue/80">{s.name}</td>
                <td className="py-2.5 px-3"><span className={`px-2 py-0.5 rounded-full text-[10px] ${s.type === '水文站' ? 'bg-cyan/10 text-cyan' : 'bg-green/10 text-green'}`}>{s.type}</span></td>
                <td className="py-2.5 px-3 text-lightblue/50"><MapPin size={11} className="inline mr-1" />{s.location}</td>
                <td className="py-2.5 px-3 font-mono text-lightblue/60">{s.thresholds.low}/{s.thresholds.high}/{s.thresholds.danger}</td>
                <td className="py-2.5 px-3"><span className={`w-2 h-2 rounded-full inline-block mr-1 ${s.status === 'online' ? 'bg-green' : 'bg-red'}`} />{s.status === 'online' ? '在线' : '离线'}</td>
                <td className="py-2.5 px-3 text-right">
                  <button onClick={() => { setEditingStation(s); setShowDialog(true); }} className="text-cyan hover:text-cyan/80 mr-2"><Edit size={13} /></button>
                  <button onClick={() => handleDelete(s.id)} className="text-red/60 hover:text-red"><Trash2 size={13} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add/Edit dialog */}
      {showDialog && editingStation && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50" onClick={() => { setShowDialog(false); setEditingStation(null); }}>
          <div className="panel p-5 w-[480px] animate-fade-in-up" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm text-cyan font-orbitron">{editingStation.id ? '编辑测站' : '新增测站'}</h3>
              <button onClick={() => { setShowDialog(false); setEditingStation(null); }} className="text-lightblue/40 hover:text-lightblue"><X size={16} /></button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] text-lightblue/40 block mb-1">名称</label>
                <input type="text" value={editingStation.name} onChange={(e) => setEditingStation({ ...editingStation, name: e.target.value })} className="w-full text-sm" />
              </div>
              <div>
                <label className="text-[10px] text-lightblue/40 block mb-1">类型</label>
                <select value={editingStation.type} onChange={(e) => setEditingStation({ ...editingStation, type: e.target.value as Station['type'] })} className="w-full text-sm">
                  <option value="水文站">水文站</option>
                  <option value="雨量站">雨量站</option>
                </select>
              </div>
              <div className="col-span-2">
                <label className="text-[10px] text-lightblue/40 block mb-1">位置描述</label>
                <input type="text" value={editingStation.location} onChange={(e) => setEditingStation({ ...editingStation, location: e.target.value })} className="w-full text-sm" />
              </div>
              <div>
                <label className="text-[10px] text-lightblue/40 block mb-1">低阈值</label>
                <input type="number" value={editingStation.thresholds.low} onChange={(e) => setEditingStation({ ...editingStation, thresholds: { ...editingStation.thresholds, low: +e.target.value } })} className="w-full text-sm" />
              </div>
              <div>
                <label className="text-[10px] text-lightblue/40 block mb-1">高阈值</label>
                <input type="number" value={editingStation.thresholds.high} onChange={(e) => setEditingStation({ ...editingStation, thresholds: { ...editingStation.thresholds, high: +e.target.value } })} className="w-full text-sm" />
              </div>
              <div>
                <label className="text-[10px] text-lightblue/40 block mb-1">危险阈值</label>
                <input type="number" value={editingStation.thresholds.danger} onChange={(e) => setEditingStation({ ...editingStation, thresholds: { ...editingStation.thresholds, danger: +e.target.value } })} className="w-full text-sm" />
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-4">
              <button onClick={() => { setShowDialog(false); setEditingStation(null); }} className="btn-danger text-xs">取消</button>
              <button onClick={handleSave} className="btn-primary text-xs">保存</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
