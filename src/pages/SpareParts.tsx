import { useState, useEffect } from 'react';
import { Plus, X, Search } from 'lucide-react';

interface SparePart {
  id: string;
  name: string;
  category: string;
  stock: number;
  safetyStock: number;
  maxStock: number;
  unit: string;
  location: string;
}

const mockParts: SparePart[] = [
  { id: 'sp1', name: '液压密封圈', category: '密封件', stock: 12, safetyStock: 5, maxStock: 50, unit: '个', location: 'A区-01-03' },
  { id: 'sp2', name: '高压油管', category: '管路', stock: 3, safetyStock: 4, maxStock: 20, unit: '根', location: 'A区-02-01' },
  { id: 'sp3', name: '开度传感器', category: '传感器', stock: 2, safetyStock: 3, maxStock: 10, unit: '个', location: 'B区-03-02' },
  { id: 'sp4', name: '轴承润滑油', category: '油料', stock: 45, safetyStock: 20, maxStock: 100, unit: 'L', location: 'C区-01-01' },
  { id: 'sp5', name: '碳刷', category: '电气', stock: 36, safetyStock: 10, maxStock: 60, unit: '个', location: 'B区-02-04' },
  { id: 'sp6', name: '继电器', category: '电气', stock: 8, safetyStock: 10, maxStock: 30, unit: '个', location: 'B区-02-01' },
  { id: 'sp7', name: '闸门钢丝绳', category: '绳缆', stock: 1, safetyStock: 2, maxStock: 5, unit: '根', location: 'A区-04-01' },
  { id: 'sp8', name: '温度传感器', category: '传感器', stock: 5, safetyStock: 3, maxStock: 15, unit: '个', location: 'B区-03-01' },
  { id: 'sp9', name: 'O型密封圈', category: '密封件', stock: 28, safetyStock: 15, maxStock: 100, unit: '个', location: 'A区-01-05' },
  { id: 'sp10', name: '变频器', category: '电气', stock: 1, safetyStock: 2, maxStock: 5, unit: '台', location: 'B区-01-01' },
];

export default function SpareParts() {
  const [loading, setLoading] = useState(true);
  const [parts, setParts] = useState<SparePart[]>(mockParts);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('全部');
  const [showDialog, setShowDialog] = useState(false);
  const [editPart, setEditPart] = useState<SparePart | null>(null);
  const [adjustQty, setAdjustQty] = useState(0);

  useEffect(() => {
    fetch('/api/maintenance/spareparts')
      .then((r) => r.json())
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const categories = ['全部', ...new Set(mockParts.map((p) => p.category))];
  const filtered = parts.filter((p) => {
    if (categoryFilter !== '全部' && p.category !== categoryFilter) return false;
    if (search && !p.name.includes(search) && !p.location.includes(search)) return false;
    return true;
  });

  const handleAdjust = () => {
    if (editPart) {
      setParts((prev) => prev.map((p) => p.id === editPart.id ? { ...p, stock: Math.max(0, p.stock + adjustQty) } : p));
      fetch(`/api/maintenance/spareparts/${editPart.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ stock: editPart.stock + adjustQty }) }).catch(() => {});
    }
    setShowDialog(false);
    setEditPart(null);
    setAdjustQty(0);
  };

  const handleAdd = () => {
    if (editPart) {
      setParts((prev) => [...prev, editPart]);
      fetch('/api/maintenance/spareparts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(editPart) }).catch(() => {});
    }
    setShowDialog(false);
    setEditPart(null);
    setAdjustQty(0);
  };

  if (loading) return <div className="h-full flex items-center justify-center text-lightblue/30">加载中...</div>;

  return (
    <div className="h-full flex flex-col gap-4 animate-fade-in-up">
      <div className="flex items-center justify-between">
        <h2 className="font-orbitron text-cyan text-sm tracking-wider">备品备件</h2>
        <button onClick={() => { setEditPart({ id: '', name: '', category: '电气', stock: 0, safetyStock: 5, maxStock: 50, unit: '个', location: '' }); setShowDialog(true); }} className="btn-primary flex items-center gap-1.5 text-xs"><Plus size={13} />新增</button>
      </div>

      <div className="flex items-center gap-3">
        <div className="flex gap-1">
          {categories.map((c) => (
            <button key={c} onClick={() => setCategoryFilter(c)} className={`px-2.5 py-1 rounded text-[10px] transition-colors ${categoryFilter === c ? 'bg-cyan/15 text-cyan border border-cyan/30' : 'text-lightblue/40 border border-transparent'}`}>{c}</button>
          ))}
        </div>
        <div className="flex-1 relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-lightblue/30" />
          <input type="text" placeholder="搜索备件..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full pl-8 text-xs" />
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-cyan/10">
              <th className="text-left py-2 px-3 text-lightblue/40 font-normal">名称</th>
              <th className="text-left py-2 px-3 text-lightblue/40 font-normal">类别</th>
              <th className="text-left py-2 px-3 text-lightblue/40 font-normal">库存/安全/最大</th>
              <th className="text-left py-2 px-3 text-lightblue/40 font-normal">库存进度</th>
              <th className="text-left py-2 px-3 text-lightblue/40 font-normal">库位</th>
              <th className="text-right py-2 px-3 text-lightblue/40 font-normal">操作</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((part) => {
              const isLow = part.stock < part.safetyStock;
              const stockPercent = (part.stock / part.maxStock) * 100;
              return (
                <tr key={part.id} className={`border-b border-cyan/5 hover:bg-cyan/5 transition-colors ${isLow ? 'bg-red/5' : ''}`}>
                  <td className="py-2.5 px-3 text-lightblue/80">
                    {part.name}
                    {isLow && <span className="ml-1.5 animate-alarm-pulse text-red text-[9px] font-mono">⚠ 低库存</span>}
                  </td>
                  <td className="py-2.5 px-3 text-lightblue/50">{part.category}</td>
                  <td className="py-2.5 px-3 font-mono text-lightblue/60">
                    <span className={isLow ? 'text-red' : 'text-cyan'}>{part.stock}</span>/{part.safetyStock}/{part.maxStock} {part.unit}
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-2.5 rounded-full bg-navy overflow-hidden border border-cyan/10 max-w-[100px]">
                        <div
                          className={`h-full rounded-full transition-all ${isLow ? 'bg-red' : stockPercent > 60 ? 'bg-green' : 'bg-orange'}`}
                          style={{ width: `${Math.min(100, stockPercent)}%` }}
                        />
                      </div>
                      <div className="relative w-3 h-3">
                        <div className="absolute left-0 h-full w-px bg-orange/60" style={{ left: `${(part.safetyStock / part.maxStock) * 100}%` }} />
                      </div>
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-lightblue/50 text-[10px]">{part.location}</td>
                  <td className="py-2.5 px-3 text-right">
                    <button onClick={() => { setEditPart(part); setAdjustQty(0); setShowDialog(true); }} className="text-cyan hover:text-cyan/80 text-[10px]">调整</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {showDialog && editPart && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50" onClick={() => { setShowDialog(false); setEditPart(null); }}>
          <div className="panel p-5 w-[420px] animate-fade-in-up" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm text-cyan font-orbitron">{editPart.id ? '调整库存' : '新增备件'}</h3>
              <button onClick={() => { setShowDialog(false); setEditPart(null); }} className="text-lightblue/40 hover:text-lightblue"><X size={16} /></button>
            </div>
            {editPart.id ? (
              <div className="space-y-3">
                <div className="flex justify-between text-sm"><span className="text-lightblue/50">{editPart.name}</span><span className="font-mono text-cyan">{editPart.stock} {editPart.unit}</span></div>
                <div>
                  <label className="text-[10px] text-lightblue/40 block mb-1">调整数量（正=入库，负=出库）</label>
                  <input type="number" value={adjustQty} onChange={(e) => setAdjustQty(+e.target.value)} className="w-full text-sm" />
                </div>
                <div className="text-xs text-lightblue/50">调整后: <span className="font-mono text-cyan">{Math.max(0, editPart.stock + adjustQty)} {editPart.unit}</span></div>
              </div>
            ) : (
              <div className="space-y-3">
                <div><label className="text-[10px] text-lightblue/40 block mb-1">名称</label><input type="text" value={editPart.name} onChange={(e) => setEditPart({ ...editPart, name: e.target.value })} className="w-full text-sm" /></div>
                <div className="grid grid-cols-2 gap-3">
                  <div><label className="text-[10px] text-lightblue/40 block mb-1">类别</label><select value={editPart.category} onChange={(e) => setEditPart({ ...editPart, category: e.target.value })} className="w-full text-sm"><option>电气</option><option>密封件</option><option>传感器</option><option>管路</option><option>油料</option><option>绳缆</option></select></div>
                  <div><label className="text-[10px] text-lightblue/40 block mb-1">单位</label><input type="text" value={editPart.unit} onChange={(e) => setEditPart({ ...editPart, unit: e.target.value })} className="w-full text-sm" /></div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div><label className="text-[10px] text-lightblue/40 block mb-1">初始库存</label><input type="number" value={editPart.stock} onChange={(e) => setEditPart({ ...editPart, stock: +e.target.value })} className="w-full text-sm" /></div>
                  <div><label className="text-[10px] text-lightblue/40 block mb-1">安全库存</label><input type="number" value={editPart.safetyStock} onChange={(e) => setEditPart({ ...editPart, safetyStock: +e.target.value })} className="w-full text-sm" /></div>
                  <div><label className="text-[10px] text-lightblue/40 block mb-1">最大库存</label><input type="number" value={editPart.maxStock} onChange={(e) => setEditPart({ ...editPart, maxStock: +e.target.value })} className="w-full text-sm" /></div>
                </div>
              </div>
            )}
            <div className="flex justify-end gap-2 mt-4">
              <button onClick={() => { setShowDialog(false); setEditPart(null); }} className="btn-danger text-xs">取消</button>
              <button onClick={editPart.id ? handleAdjust : handleAdd} className="btn-primary text-xs">{editPart.id ? '确认调整' : '新增'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
