import { useState, useEffect } from 'react';
import { Plus, X, Search } from 'lucide-react';
import StatusBadge from '@/components/StatusBadge';

type WOPriority = 'high' | 'medium' | 'low';
type WOStatus = 'created' | 'assigned' | 'in_progress' | 'completed' | 'closed';

interface WorkOrder {
  id: string;
  title: string;
  description: string;
  priority: WOPriority;
  status: WOStatus;
  equipment: string;
  assignee: string;
  createdAt: string;
  deadline: string;
  spareParts?: { name: string; quantity: number }[];
}

const mockWorkOrders: WorkOrder[] = [
  { id: 'wo1', title: '2号闸门液压系统检修', description: '液压系统压力偏低，需检查管路和密封件', priority: 'high', status: 'in_progress', equipment: '2号泄洪闸门', assignee: '赵刚', createdAt: '2025-06-05', deadline: '2025-06-06', spareParts: [{ name: '液压密封圈', quantity: 4 }, { name: '高压油管', quantity: 2 }] },
  { id: 'wo2', title: '3号机组轴承检查', description: '轴承温度偏高，需停机检查', priority: 'high', status: 'assigned', equipment: '3号水轮发电机组', assignee: '刘伟', createdAt: '2025-06-05', deadline: '2025-06-07' },
  { id: 'wo3', title: '1号闸门传感器更换', description: '开度传感器通信中断，需更换', priority: 'medium', status: 'created', equipment: '1号泄洪闸门', assignee: '', createdAt: '2025-06-05', deadline: '2025-06-08', spareParts: [{ name: '开度传感器', quantity: 1 }] },
  { id: 'wo4', title: '4号机组年度检修', description: '年度检修保养', priority: 'medium', status: 'in_progress', equipment: '4号水轮发电机组', assignee: '孙磊', createdAt: '2025-06-04', deadline: '2025-06-12', spareParts: [{ name: '轴承润滑油', quantity: 20 }, { name: '碳刷', quantity: 12 }] },
  { id: 'wo5', title: '船闸启闭机润滑保养', description: '定期润滑保养', priority: 'low', status: 'completed', equipment: '一线船闸', assignee: '陈峰', createdAt: '2025-06-03', deadline: '2025-06-05' },
];

const statusFlow: WOStatus[] = ['created', 'assigned', 'in_progress', 'completed', 'closed'];
const statusLabels: Record<WOStatus, string> = { created: '已创建', assigned: '已指派', in_progress: '进行中', completed: '已完成', closed: '已关闭' };

const priorityColors: Record<WOPriority, string> = { high: 'bg-red', medium: 'bg-orange', low: 'bg-lightblue/30' };

export default function WorkOrders() {
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState<WorkOrder[]>(mockWorkOrders);
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [newOrder, setNewOrder] = useState<Partial<WorkOrder>>({ priority: 'medium', status: 'created' });

  useEffect(() => {
    fetch('/api/maintenance/workorders')
      .then((r) => r.json())
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = orders.filter((o) => !search || o.title.includes(search) || o.equipment.includes(search));

  const handleCreate = () => {
    if (!newOrder.title) return;
    const order: WorkOrder = {
      id: 'wo' + Date.now(),
      title: newOrder.title || '',
      description: newOrder.description || '',
      priority: newOrder.priority as WOPriority || 'medium',
      status: 'created',
      equipment: newOrder.equipment || '',
      assignee: '',
      createdAt: new Date().toISOString().split('T')[0],
      deadline: newOrder.deadline || '',
    };
    setOrders([order, ...orders]);
    fetch('/api/maintenance/workorders', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(order) }).catch(() => {});
    setShowCreate(false);
    setNewOrder({ priority: 'medium', status: 'created' });
  };

  if (loading) return <div className="h-full flex items-center justify-center text-lightblue/30">加载中...</div>;

  return (
    <div className="h-full flex flex-col gap-4 animate-fade-in-up">
      <div className="flex items-center justify-between">
        <h2 className="font-orbitron text-cyan text-sm tracking-wider">工单管理</h2>
        <button onClick={() => setShowCreate(true)} className="btn-primary flex items-center gap-1.5 text-xs"><Plus size={13} />创建工单</button>
      </div>

      <div className="relative">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-lightblue/30" />
        <input type="text" placeholder="搜索工单..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full pl-8 text-xs" />
      </div>

      <div className="flex-1 space-y-2 overflow-y-auto">
        {filtered.map((order) => {
          const statusIdx = statusFlow.indexOf(order.status);
          return (
            <div key={order.id} className="panel p-3">
              <div className="flex items-start gap-3">
                <div className={`w-1 rounded-full ${priorityColors[order.priority]}`} style={{ minHeight: 60 }} />
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm text-lightblue/80">{order.title}</span>
                    <StatusBadge status={order.status === 'in_progress' ? 'running' : order.status === 'completed' || order.status === 'closed' ? 'stopped' : order.status === 'assigned' ? 'maintenance' : 'fault'} label={statusLabels[order.status]} size="sm" />
                  </div>
                  <p className="text-xs text-lightblue/50 mb-2">{order.description}</p>
                  <div className="flex items-center gap-4 text-[10px] text-lightblue/30 mb-2">
                    <span>设备: {order.equipment}</span>
                    <span>负责人: {order.assignee || '待指派'}</span>
                    <span>截止: {order.deadline}</span>
                  </div>
                  {/* Status flow */}
                  <div className="flex items-center gap-0.5">
                    {statusFlow.map((s, i) => (
                      <div key={s} className="flex items-center">
                        <div className={`w-2 h-2 rounded-full ${i <= statusIdx ? 'bg-cyan' : 'bg-lightblue/15'}`} />
                        {i < statusFlow.length - 1 && <div className={`w-6 h-0.5 ${i < statusIdx ? 'bg-cyan' : 'bg-lightblue/10'}`} />}
                      </div>
                    ))}
                  </div>
                  {order.spareParts && order.spareParts.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {order.spareParts.map((sp, i) => (
                        <span key={i} className="px-1.5 py-0.5 rounded bg-navy border border-cyan/10 text-[9px] text-lightblue/50">{sp.name} ×{sp.quantity}</span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Create dialog */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50" onClick={() => setShowCreate(false)}>
          <div className="panel p-5 w-[480px] animate-fade-in-up" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm text-cyan font-orbitron">创建工单</h3>
              <button onClick={() => setShowCreate(false)} className="text-lightblue/40 hover:text-lightblue"><X size={16} /></button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-[10px] text-lightblue/40 block mb-1">工单标题</label>
                <input type="text" value={newOrder.title || ''} onChange={(e) => setNewOrder({ ...newOrder, title: e.target.value })} className="w-full text-sm" />
              </div>
              <div>
                <label className="text-[10px] text-lightblue/40 block mb-1">描述</label>
                <textarea value={newOrder.description || ''} onChange={(e) => setNewOrder({ ...newOrder, description: e.target.value })} rows={3} className="w-full text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] text-lightblue/40 block mb-1">优先级</label>
                  <select value={newOrder.priority} onChange={(e) => setNewOrder({ ...newOrder, priority: e.target.value as WOPriority })} className="w-full text-sm">
                    <option value="high">紧急</option>
                    <option value="medium">一般</option>
                    <option value="low">低</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] text-lightblue/40 block mb-1">关联设备</label>
                  <input type="text" value={newOrder.equipment || ''} onChange={(e) => setNewOrder({ ...newOrder, equipment: e.target.value })} className="w-full text-sm" />
                </div>
                <div>
                  <label className="text-[10px] text-lightblue/40 block mb-1">截止日期</label>
                  <input type="date" value={newOrder.deadline || ''} onChange={(e) => setNewOrder({ ...newOrder, deadline: e.target.value })} className="w-full text-sm" />
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-4">
              <button onClick={() => setShowCreate(false)} className="btn-danger text-xs">取消</button>
              <button onClick={handleCreate} className="btn-primary text-xs">创建</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
