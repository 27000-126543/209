import { useState, useEffect } from 'react';
import { CheckCircle, XCircle, Clock, MessageSquare } from 'lucide-react';

type SchemeStatus = 'pending' | 'approved' | 'rejected';

interface Scheme {
  id: string;
  name: string;
  status: SchemeStatus;
  createdAt: string;
  creator: string;
  scores: { floodSafety: number; powerBenefit: number; waterSupply: number; ecologicalFlow: number };
  totalFlow: number;
  totalPower: number;
  estimatedLevel: number;
  timeline: { action: string; time: string; user: string }[];
  comment?: string;
}

const mockSchemes: Scheme[] = [
  {
    id: 'sch1', name: '方案A - 汛期防洪调度', status: 'pending', createdAt: '2025-06-05 14:30', creator: '张调度',
    scores: { floodSafety: 92, powerBenefit: 58, waterSupply: 65, ecologicalFlow: 72 },
    totalFlow: 535, totalPower: 113, estimatedLevel: 141.8,
    timeline: [{ action: '创建方案', time: '14:30', user: '张调度' }],
  },
  {
    id: 'sch2', name: '方案B - 均衡调度', status: 'pending', createdAt: '2025-06-05 13:15', creator: '李调度',
    scores: { floodSafety: 78, powerBenefit: 75, waterSupply: 78, ecologicalFlow: 68 },
    totalFlow: 346, totalPower: 168, estimatedLevel: 142.8,
    timeline: [{ action: '创建方案', time: '13:15', user: '李调度' }],
  },
  {
    id: 'sch3', name: '方案C - 枯水期蓄水调度', status: 'approved', createdAt: '2025-06-04 10:00', creator: '张调度',
    scores: { floodSafety: 70, powerBenefit: 82, waterSupply: 80, ecologicalFlow: 75 },
    totalFlow: 210, totalPower: 180, estimatedLevel: 143.0,
    timeline: [
      { action: '创建方案', time: '10:00', user: '张调度' },
      { action: '技术审查通过', time: '10:45', user: '王工程师' },
      { action: '审批通过', time: '11:30', user: '赵主任' },
    ],
    comment: '方案合理，同意执行',
  },
  {
    id: 'sch4', name: '方案D - 紧急泄洪', status: 'rejected', createdAt: '2025-06-03 08:20', creator: '李调度',
    scores: { floodSafety: 95, powerBenefit: 30, waterSupply: 40, ecologicalFlow: 35 },
    totalFlow: 800, totalPower: 60, estimatedLevel: 140.5,
    timeline: [
      { action: '创建方案', time: '08:20', user: '李调度' },
      { action: '技术审查驳回', time: '09:00', user: '王工程师' },
    ],
    comment: '泄流量过大，下游安全风险较高，请调整后重新提交',
  },
];

const statusConfig: Record<SchemeStatus, { label: string; color: string; icon: React.ElementType }> = {
  pending: { label: '待审批', color: 'orange', icon: Clock },
  approved: { label: '已通过', color: 'green', icon: CheckCircle },
  rejected: { label: '已驳回', color: 'red', icon: XCircle },
};

export default function DispatchApproval() {
  const [loading, setLoading] = useState(true);
  const [schemes, setSchemes] = useState<Scheme[]>(mockSchemes);
  const [filter, setFilter] = useState<SchemeStatus | 'all'>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [comment, setComment] = useState('');

  useEffect(() => {
    fetch('/api/dispatch/schemes')
      .then((r) => r.json())
      .then((d) => {
        if (d?.success && d?.data) {
          const mapped = d.data.map((s: any) => {
            const statusMap: Record<string, SchemeStatus> = {
              pending_approval: 'pending',
              approved: 'approved',
              rejected: 'rejected',
            };
            return {
              id: s.id,
              name: `方案 ${s.id.slice(0, 4)}`,
              status: statusMap[s.status] || 'pending',
              createdAt: new Date(s.createdAt).toLocaleString('zh-CN'),
              creator: '调度员',
              scores: {
                floodSafety: s.results?.scores?.floodSafety || 80,
                powerBenefit: s.results?.scores?.powerBenefit || 80,
                waterSupply: s.results?.scores?.supplyGuarantee || 80,
                ecologicalFlow: s.results?.scores?.ecoCompliance || 80,
              },
              totalFlow: s.results?.gateOpenings?.reduce((sum: number, g: any) => sum + g.opening * 200, 0) || 0,
              totalPower: s.results?.generatorOutputs?.reduce((sum: number, g: any) => sum + g.output, 0) || 0,
              estimatedLevel: 170,
              timeline: [
                { action: '创建方案', time: new Date(s.createdAt).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }), user: '调度员' },
                ...(s.status === 'approved' ? [{ action: '审批通过', time: '当前时间', user: '总工程师' }] : []),
                ...(s.status === 'rejected' ? [{ action: '审批驳回', time: '当前时间', user: '总工程师' }] : []),
              ],
              comment: s.approvalComments?.[s.approvalComments.length - 1]?.comment,
            };
          });
          if (mapped.length > 0) setSchemes(mapped);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = schemes.filter((s) => filter === 'all' || s.status === filter);
  const selected = schemes.find((s) => s.id === selectedId);

  const handleAction = (id: string, action: 'approved' | 'rejected') => {
    setSchemes((prev) =>
      prev.map((s) =>
        s.id === id
          ? {
              ...s,
              status: action,
              comment: comment || s.comment,
              timeline: [...s.timeline, { action: action === 'approved' ? '审批通过' : '审批驳回', time: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }), user: '当前用户' }],
            }
          : s
      )
    );
    const endpoint = action === 'approved' ? 'approve' : 'reject';
    fetch(`/api/dispatch/schemes/${id}/${endpoint}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ comment }) }).catch(() => {});
    setSelectedId(null);
    setComment('');
  };

  if (loading) return <div className="h-full flex items-center justify-center text-lightblue/30">加载中...</div>;

  return (
    <div className="h-full flex flex-col gap-4 animate-fade-in-up">
      <div className="flex items-center justify-between">
        <h2 className="font-orbitron text-cyan text-sm tracking-wider">方案审批</h2>
        <div className="flex gap-1">
          {(['all', 'pending', 'approved', 'rejected'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1 rounded text-xs transition-colors ${filter === f ? 'bg-cyan/15 text-cyan border border-cyan/30' : 'text-lightblue/50 border border-transparent'}`}
            >
              {f === 'all' ? '全部' : statusConfig[f].label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 grid grid-cols-[1fr_400px] gap-4 min-h-0">
        {/* List */}
        <div className="space-y-2 overflow-y-auto">
          {filtered.map((s) => {
            const cfg = statusConfig[s.status];
            const Icon = cfg.icon;
            return (
              <div
                key={s.id}
                onClick={() => setSelectedId(s.id)}
                className={`panel p-4 cursor-pointer transition-all hover:border-cyan/20 ${selectedId === s.id ? 'border-cyan/30 bg-cyan/5' : ''}`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-lightblue/80">{s.name}</span>
                  <span className={`flex items-center gap-1 text-xs text-${cfg.color}`}>
                    <Icon size={12} />{cfg.label}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-2 text-[10px]">
                  <div><span className="text-lightblue/30">防洪</span><div className="font-mono text-lightblue/60">{s.scores.floodSafety}</div></div>
                  <div><span className="text-lightblue/30">发电</span><div className="font-mono text-lightblue/60">{s.scores.powerBenefit}</div></div>
                  <div><span className="text-lightblue/30">供水</span><div className="font-mono text-lightblue/60">{s.scores.waterSupply}</div></div>
                  <div><span className="text-lightblue/30">生态</span><div className="font-mono text-lightblue/60">{s.scores.ecologicalFlow}</div></div>
                </div>
                <div className="flex items-center justify-between mt-2 text-[10px] text-lightblue/30">
                  <span>{s.creator} · {s.createdAt}</span>
                  <span>流量:{s.totalFlow}m³/s 功率:{s.totalPower}MW</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Detail */}
        <div className="panel p-4 overflow-y-auto">
          {selected ? (
            <div className="space-y-4">
              <h3 className="text-sm text-cyan font-orbitron">{selected.name}</h3>
              <div className="grid grid-cols-3 gap-3 text-xs">
                <div className="text-center p-2 bg-navy rounded border border-cyan/10">
                  <div className="text-[10px] text-lightblue/40">总泄流量</div>
                  <div className="font-mono text-lg text-cyan">{selected.totalFlow}</div>
                  <div className="text-[9px] text-lightblue/30">m³/s</div>
                </div>
                <div className="text-center p-2 bg-navy rounded border border-cyan/10">
                  <div className="text-[10px] text-lightblue/40">总发电</div>
                  <div className="font-mono text-lg text-green">{selected.totalPower}</div>
                  <div className="text-[9px] text-lightblue/30">MW</div>
                </div>
                <div className="text-center p-2 bg-navy rounded border border-cyan/10">
                  <div className="text-[10px] text-lightblue/40">预估水位</div>
                  <div className="font-mono text-lg text-orange">{selected.estimatedLevel}</div>
                  <div className="text-[9px] text-lightblue/30">m</div>
                </div>
              </div>

              <div>
                <div className="text-[10px] text-lightblue/40 mb-2">审批流程</div>
                <div className="space-y-2">
                  {selected.timeline.map((t, i) => (
                    <div key={i} className="flex items-center gap-2 text-xs">
                      <div className={`w-2 h-2 rounded-full ${i === selected.timeline.length - 1 ? 'bg-cyan' : 'bg-lightblue/20'}`} />
                      <span className="text-lightblue/60">{t.action}</span>
                      <span className="text-lightblue/30 ml-auto font-mono">{t.time}</span>
                      <span className="text-lightblue/40">{t.user}</span>
                    </div>
                  ))}
                </div>
              </div>

              {selected.comment && (
                <div className="p-2 rounded bg-navy border border-cyan/10">
                  <div className="text-[10px] text-lightblue/40 mb-1"><MessageSquare size={10} className="inline mr-1" />审批意见</div>
                  <div className="text-xs text-lightblue/60">{selected.comment}</div>
                </div>
              )}

              {selected.status === 'pending' && (
                <div className="space-y-3">
                  <textarea
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="输入审批意见..."
                    rows={3}
                    className="w-full text-xs"
                  />
                  <div className="flex gap-2">
                    <button onClick={() => handleAction(selected.id, 'approved')} className="btn-primary flex-1 flex items-center justify-center gap-1.5 text-xs">
                      <CheckCircle size={13} />通过
                    </button>
                    <button onClick={() => handleAction(selected.id, 'rejected')} className="btn-danger flex-1 flex items-center justify-center gap-1.5 text-xs">
                      <XCircle size={13} />驳回
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="h-full flex items-center justify-center text-lightblue/30 text-sm">
              选择左侧方案查看详情
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
