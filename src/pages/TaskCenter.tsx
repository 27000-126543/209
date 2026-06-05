import { useState, useEffect } from 'react';
import { CheckCircle, Clock, AlertCircle, ChevronDown, ChevronUp, MessageSquare } from 'lucide-react';
import { useAppStore, type UserRole } from '@/stores/appStore';

type TaskStatus = 'pending' | 'confirmed' | 'completed' | 'adjustment';

interface Task {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: 'high' | 'medium' | 'low';
  assignee: string;
  role: UserRole;
  createdAt: string;
  deadline: string;
  details?: string;
}

const mockTasks: Task[] = [
  { id: 't1', title: '调整1号闸门开度至85%', description: '根据调度方案，将1号闸门开度调整至85%', status: 'pending', priority: 'high', assignee: '操作员王伟', role: 'operator', createdAt: '14:35', deadline: '15:00', details: '当前开度75%，目标85%，注意观察下游水位变化' },
  { id: 't2', title: '启动3号发电机组', description: '发电功率不足，启动3号机组并网运行', status: 'pending', priority: 'medium', assignee: '操作员李强', role: 'operator', createdAt: '14:20', deadline: '15:30', details: '机组停机超过72小时，需按规程执行启动前检查' },
  { id: 't3', title: '检查2号闸门液压系统', description: '液压系统压力异常，需现场检查', status: 'confirmed', priority: 'high', assignee: '检修员赵刚', role: 'operator', createdAt: '13:15', deadline: '14:00', details: '压力读数偏低15%，可能存在泄漏' },
  { id: 't4', title: '上报降雨量数据', description: '整理近6小时降雨数据上报防汛办', status: 'completed', priority: 'low', assignee: '调度员张明', role: 'dispatcher', createdAt: '12:00', deadline: '13:00' },
  { id: 't5', title: '调整溢洪道闸门', description: '按新方案调整溢洪道开度', status: 'adjustment', priority: 'medium', assignee: '操作员王伟', role: 'operator', createdAt: '11:30', deadline: '12:30', details: '操作员反馈水位变化过快，请求调整方案' },
];

const statusConfig: Record<TaskStatus, { label: string; color: string; icon: React.ElementType }> = {
  pending: { label: '待执行', color: 'orange', icon: Clock },
  confirmed: { label: '执行中', color: 'cyan', icon: AlertCircle },
  completed: { label: '已完成', color: 'green', icon: CheckCircle },
  adjustment: { label: '申请调整', color: 'yellow-500', icon: MessageSquare },
};

const priorityConfig = { high: { label: '紧急', color: 'red' }, medium: { label: '一般', color: 'orange' }, low: { label: '低', color: 'lightblue/40' } };

export default function TaskCenter() {
  const { currentUser } = useAppStore();
  const [loading, setLoading] = useState(true);
  const [tasks, setTasks] = useState<Task[]>(mockTasks);
  const [filter, setFilter] = useState<'all' | TaskStatus>('all');
  const [roleFilter, setRoleFilter] = useState<UserRole | 'all'>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [adjustDialog, setAdjustDialog] = useState<string | null>(null);
  const [adjustReason, setAdjustReason] = useState('');

  useEffect(() => {
    fetch('/api/tasks')
      .then((r) => r.json())
      .then((d) => {
        if (d?.success && d?.data) {
          const roleMap: Record<string, UserRole> = {
            duty_officer: 'operator',
            power_operator: 'operator',
            lock_operator: 'operator',
            hydrologist: 'dispatcher',
          };
          const statusMap: Record<string, TaskStatus> = {
            pending: 'pending',
            confirmed: 'confirmed',
            completed: 'completed',
            adjustment_requested: 'adjustment',
            adjustment_approved: 'adjustment',
            adjustment_rejected: 'pending',
          };
          const mapped = d.data.map((t: any) => ({
            id: t.id,
            title: t.content,
            description: t.content,
            status: statusMap[t.status] || 'pending',
            priority: t.role === 'duty_officer' ? 'high' : 'medium',
            assignee: '值班人员',
            role: roleMap[t.role] || 'operator',
            createdAt: new Date(t.createdAt).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }),
            deadline: new Date(new Date(t.createdAt).getTime() + 3600000).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }),
            details: `方案编号: ${t.schemeId}`,
          }));
          if (mapped.length > 0) setTasks(mapped);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = tasks.filter((t) => {
    if (filter !== 'all' && t.status !== filter) return false;
    if (roleFilter !== 'all' && t.role !== roleFilter) return false;
    return true;
  });

  const handleConfirm = (id: string) => {
    setTasks((prev) => prev.map((t) => t.id === id ? { ...t, status: 'confirmed' as TaskStatus } : t));
    fetch(`/api/tasks/${id}/confirm`, { method: 'PUT' }).catch(() => {});
  };

  const handleComplete = (id: string) => {
    setTasks((prev) => prev.map((t) => t.id === id ? { ...t, status: 'completed' as TaskStatus } : t));
    fetch(`/api/tasks/${id}/complete`, { method: 'PUT' }).catch(() => {});
  };

  const handleAdjust = () => {
    if (adjustDialog && adjustReason) {
      setTasks((prev) => prev.map((t) => t.id === adjustDialog ? { ...t, status: 'adjustment' as TaskStatus } : t));
      fetch(`/api/tasks/${adjustDialog}/request-adjustment`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reason: adjustReason }) }).catch(() => {});
      setAdjustDialog(null);
      setAdjustReason('');
    }
  };

  if (loading) return <div className="h-full flex items-center justify-center text-lightblue/30">加载中...</div>;

  return (
    <div className="h-full flex flex-col gap-4 animate-fade-in-up">
      <div className="flex items-center justify-between">
        <h2 className="font-orbitron text-cyan text-sm tracking-wider">任务中心</h2>
        <div className="flex gap-2">
          {(['all', 'pending', 'confirmed', 'completed', 'adjustment'] as const).map((f) => (
            <button key={f} onClick={() => setFilter(f)} className={`px-2.5 py-1 rounded text-[11px] transition-colors ${filter === f ? 'bg-cyan/15 text-cyan border border-cyan/30' : 'text-lightblue/40 border border-transparent'}`}>
              {f === 'all' ? '全部' : statusConfig[f].label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-2 text-xs">
        <span className="text-lightblue/40">角色筛选:</span>
        {(['all', 'dispatcher', 'operator', 'admin'] as const).map((r) => (
          <button key={r} onClick={() => setRoleFilter(r)} className={`px-2 py-0.5 rounded text-[10px] ${roleFilter === r ? 'bg-cyan/10 text-cyan' : 'text-lightblue/30'}`}>
            {r === 'all' ? '全部' : r === 'dispatcher' ? '调度员' : r === 'operator' ? '操作员' : '管理员'}
          </button>
        ))}
      </div>

      <div className="flex-1 space-y-2 overflow-y-auto">
        {filtered.map((task) => {
          const sc = statusConfig[task.status];
          const pc = priorityConfig[task.priority];
          const Icon = sc.icon;
          const isExpanded = expandedId === task.id;
          return (
            <div key={task.id} className="panel p-3">
              <div className="flex items-start gap-3">
                <div className={`w-1 h-full min-h-[40px] rounded-full bg-${pc.color}`} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm text-lightblue/80">{task.title}</span>
                    <span className={`flex items-center gap-1 text-[10px] text-${sc.color}`}><Icon size={11} />{sc.label}</span>
                  </div>
                  <p className="text-xs text-lightblue/50 mb-2">{task.description}</p>
                  <div className="flex items-center gap-4 text-[10px] text-lightblue/30">
                    <span>{task.assignee}</span>
                    <span>创建: {task.createdAt}</span>
                    <span>截止: {task.deadline}</span>
                  </div>
                  <div className="flex items-center gap-2 mt-2">
                    {task.status === 'pending' && currentUser.role !== 'viewer' && (
                      <>
                        <button onClick={() => handleConfirm(task.id)} className="btn-primary text-[10px] py-1 px-3">确认执行</button>
                        <button onClick={() => setAdjustDialog(task.id)} className="text-[10px] text-orange hover:underline">申请调整</button>
                      </>
                    )}
                    {task.status === 'confirmed' && (
                      <button onClick={() => handleComplete(task.id)} className="btn-primary text-[10px] py-1 px-3">完成</button>
                    )}
                    {task.details && (
                      <button onClick={() => setExpandedId(isExpanded ? null : task.id)} className="text-[10px] text-cyan hover:text-cyan/80 ml-auto flex items-center gap-1">
                        {isExpanded ? <ChevronUp size={11} /> : <ChevronDown size={11} />}详情
                      </button>
                    )}
                  </div>
                  {isExpanded && task.details && (
                    <div className="mt-2 p-2 bg-navy rounded border border-cyan/10 text-xs text-lightblue/60">{task.details}</div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Adjust dialog */}
      {adjustDialog && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50" onClick={() => setAdjustDialog(null)}>
          <div className="panel p-5 w-[400px] animate-fade-in-up" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-sm text-cyan font-orbitron mb-3">申请调整</h3>
            <textarea value={adjustReason} onChange={(e) => setAdjustReason(e.target.value)} placeholder="输入调整原因..." rows={4} className="w-full text-xs" />
            <div className="flex justify-end gap-2 mt-3">
              <button onClick={() => setAdjustDialog(null)} className="btn-danger text-xs">取消</button>
              <button onClick={handleAdjust} className="btn-primary text-xs">提交</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
