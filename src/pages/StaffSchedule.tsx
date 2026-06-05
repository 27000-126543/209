import { useState } from 'react';
import { ChevronLeft, ChevronRight, Shuffle, X } from 'lucide-react';

interface StaffMember {
  id: string;
  name: string;
  role: string;
  skills: { name: string; color: string }[];
}

interface ShiftAssignment {
  staffId: string;
  day: number;
  shift: 'morning' | 'afternoon' | 'night';
}

const mockStaff: StaffMember[] = [
  { id: 's1', name: '王伟', role: '操作员', skills: [{ name: '闸门操作', color: 'cyan' }, { name: '液压维修', color: 'orange' }] },
  { id: 's2', name: '李强', role: '操作员', skills: [{ name: '机组操作', color: 'green' }, { name: '电气维修', color: 'yellow-500' }] },
  { id: 's3', name: '赵刚', role: '检修员', skills: [{ name: '液压维修', color: 'orange' }, { name: '机械维修', color: 'cyan' }] },
  { id: 's4', name: '刘伟', role: '检修员', skills: [{ name: '电气维修', color: 'yellow-500' }, { name: '自动化', color: 'green' }] },
  { id: 's5', name: '孙磊', role: '操作员', skills: [{ name: '机组操作', color: 'green' }, { name: '闸门操作', color: 'cyan' }] },
  { id: 's6', name: '陈峰', role: '检修员', skills: [{ name: '机械维修', color: 'cyan' }, { name: '焊接', color: 'orange' }] },
];

const mockAssignments: ShiftAssignment[] = [
  { staffId: 's1', day: 0, shift: 'morning' }, { staffId: 's2', day: 0, shift: 'afternoon' }, { staffId: 's3', day: 0, shift: 'night' },
  { staffId: 's4', day: 1, shift: 'morning' }, { staffId: 's5', day: 1, shift: 'afternoon' }, { staffId: 's6', day: 1, shift: 'night' },
  { staffId: 's1', day: 2, shift: 'afternoon' }, { staffId: 's2', day: 2, shift: 'night' }, { staffId: 's3', day: 2, shift: 'morning' },
  { staffId: 's4', day: 3, shift: 'afternoon' }, { staffId: 's5', day: 3, shift: 'night' }, { staffId: 's6', day: 3, shift: 'morning' },
  { staffId: 's1', day: 4, shift: 'night' }, { staffId: 's2', day: 4, shift: 'morning' }, { staffId: 's3', day: 4, shift: 'afternoon' },
  { staffId: 's4', day: 5, shift: 'night' }, { staffId: 's5', day: 5, shift: 'morning' }, { staffId: 's6', day: 5, shift: 'afternoon' },
  { staffId: 's1', day: 6, shift: 'morning' }, { staffId: 's2', day: 6, shift: 'afternoon' }, { staffId: 's3', day: 6, shift: 'night' },
];

const shiftLabels = { morning: '早班', afternoon: '中班', night: '夜班' } as const;
const shiftColors = { morning: 'border-cyan/30 bg-cyan/5', afternoon: 'border-green/30 bg-green/5', night: 'border-orange/30 bg-orange/5' } as const;

export default function StaffSchedule() {
  const [weekOffset, setWeekOffset] = useState(0);
  const [assignments, setAssignments] = useState<ShiftAssignment[]>(mockAssignments);
  const [swapDialog, setSwapDialog] = useState<{ from: ShiftAssignment; to?: ShiftAssignment } | null>(null);

  const getWeekDays = () => {
    const today = new Date();
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - today.getDay() + 1 + weekOffset * 7);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(startOfWeek);
      d.setDate(startOfWeek.getDate() + i);
      return { date: d, label: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'][i] };
    });
  };

  const weekDays = getWeekDays();

  const handleAutoGenerate = () => {
    const shifts: ShiftAssignment[] = [];
    mockStaff.forEach((staff, i) => {
      weekDays.forEach((_, dayIdx) => {
        const shift = (['morning', 'afternoon', 'night'] as const)[(i + dayIdx) % 3];
        shifts.push({ staffId: staff.id, day: dayIdx, shift });
      });
    });
    setAssignments(shifts);
  };

  const getAssignmentsForCell = (day: number, shift: 'morning' | 'afternoon' | 'night') =>
    assignments.filter((a) => a.day === day && a.shift === shift);

  return (
    <div className="h-full flex flex-col gap-4 animate-fade-in-up">
      <div className="flex items-center justify-between">
        <h2 className="font-orbitron text-cyan text-sm tracking-wider">排班管理</h2>
        <div className="flex items-center gap-2">
          <button onClick={() => setWeekOffset((w) => w - 1)} className="p-1.5 rounded hover:bg-cyan/10 text-lightblue/50 hover:text-cyan"><ChevronLeft size={16} /></button>
          <span className="text-xs text-lightblue/60 font-mono">
            {weekDays[0].date.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' })} - {weekDays[6].date.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' })}
          </span>
          <button onClick={() => setWeekOffset((w) => w + 1)} className="p-1.5 rounded hover:bg-cyan/10 text-lightblue/50 hover:text-cyan"><ChevronRight size={16} /></button>
          <button onClick={handleAutoGenerate} className="btn-primary flex items-center gap-1.5 text-xs ml-2"><Shuffle size={13} />自动排班</button>
        </div>
      </div>

      {/* Staff cards */}
      <div className="flex gap-2 overflow-x-auto pb-2">
        {mockStaff.map((staff) => (
          <div key={staff.id} className="panel p-2 min-w-[140px] shrink-0">
            <div className="text-xs text-lightblue/80 mb-1">{staff.name}</div>
            <div className="text-[9px] text-lightblue/40 mb-1.5">{staff.role}</div>
            <div className="flex flex-wrap gap-0.5">
              {staff.skills.map((sk) => (
                <span key={sk.name} className={`px-1.5 py-0.5 rounded text-[8px] text-${sk.color} bg-${sk.color}/10 border border-${sk.color}/20`}>{sk.name}</span>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Schedule grid */}
      <div className="flex-1 min-h-0 overflow-auto">
        <div className="grid grid-cols-[60px_repeat(7,1fr)] gap-1">
          <div />
          {weekDays.map((d, i) => (
            <div key={i} className="text-center text-[10px] text-lightblue/40 pb-1">
              <div>{d.label}</div>
              <div className="font-mono text-lightblue/30">{d.date.getDate()}</div>
            </div>
          ))}

          {(['morning', 'afternoon', 'night'] as const).map((shift) => (
            <>
              <div key={shift + '-label'} className="flex items-center text-[10px] text-lightblue/40">{shiftLabels[shift]}</div>
              {weekDays.map((_, dayIdx) => {
                const cellAssignments = getAssignmentsForCell(dayIdx, shift);
                return (
                  <div key={`${shift}-${dayIdx}`} className={`panel p-1.5 min-h-[50px] border ${shiftColors[shift]}`}>
                    {cellAssignments.map((a) => {
                      const staff = mockStaff.find((s) => s.id === a.staffId);
                      if (!staff) return null;
                      return (
                        <div
                          key={a.staffId}
                          className="text-[10px] text-lightblue/70 cursor-pointer hover:text-cyan transition-colors"
                          onClick={() => setSwapDialog({ from: a })}
                        >
                          {staff.name}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </>
          ))}
        </div>
      </div>

      {/* Swap dialog */}
      {swapDialog && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50" onClick={() => setSwapDialog(null)}>
          <div className="panel p-5 w-[360px] animate-fade-in-up" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm text-cyan font-orbitron">换班申请</h3>
              <button onClick={() => setSwapDialog(null)} className="text-lightblue/40 hover:text-lightblue"><X size={16} /></button>
            </div>
            <div className="text-xs text-lightblue/60 mb-2">
              {mockStaff.find((s) => s.id === swapDialog.from.staffId)?.name} - {weekDays[swapDialog.from.day]?.label} {shiftLabels[swapDialog.from.shift]}
            </div>
            <div className="text-[10px] text-lightblue/40 mb-2">选择换班对象：</div>
            <div className="space-y-1 max-h-[200px] overflow-y-auto">
              {mockStaff.filter((s) => s.id !== swapDialog.from.staffId).map((staff) => (
                <button
                  key={staff.id}
                  onClick={() => {
                    fetch('/api/schedule/shift-swaps', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ requesterId: swapDialog.from.staffId, targetId: staff.id, date: new Date().toISOString().slice(0,10), shift: swapDialog.from.shift, reason: '个人原因' }),
                    }).catch(() => {});
                    setSwapDialog(null);
                  }}
                  className="w-full text-left px-3 py-2 rounded text-xs text-lightblue/60 hover:bg-cyan/10 hover:text-cyan transition-colors"
                >
                  {staff.name} ({staff.role})
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
