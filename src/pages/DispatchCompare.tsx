import { useState, useEffect } from 'react';
import ReactECharts from 'echarts-for-react';

interface Scheme {
  id: string;
  name: string;
  scores: { floodSafety: number; powerBenefit: number; waterSupply: number; ecologicalFlow: number };
  gates: { name: string; opening: number; flow: number }[];
  generators: { name: string; output: number; maxOutput: number }[];
  totalFlow: number;
  totalPower: number;
  estimatedLevel: number;
}

const mockSchemes: Scheme[] = [
  {
    id: 'sch1', name: '方案A - 优先防洪',
    scores: { floodSafety: 92, powerBenefit: 58, waterSupply: 65, ecologicalFlow: 72 },
    gates: [{ name: '1号闸门', opening: 85, flow: 178 }, { name: '2号闸门', opening: 70, flow: 147 }, { name: '3号闸门', opening: 60, flow: 126 }, { name: '溢洪道', opening: 40, flow: 84 }],
    generators: [{ name: '1号机组', output: 35, maxOutput: 60 }, { name: '2号机组', output: 30, maxOutput: 60 }, { name: '3号机组', output: 20, maxOutput: 60 }, { name: '4号机组', output: 28, maxOutput: 60 }],
    totalFlow: 535, totalPower: 113, estimatedLevel: 141.8,
  },
  {
    id: 'sch2', name: '方案B - 均衡调度',
    scores: { floodSafety: 78, powerBenefit: 75, waterSupply: 78, ecologicalFlow: 68 },
    gates: [{ name: '1号闸门', opening: 60, flow: 126 }, { name: '2号闸门', opening: 50, flow: 105 }, { name: '3号闸门', opening: 40, flow: 84 }, { name: '溢洪道', opening: 15, flow: 31 }],
    generators: [{ name: '1号机组', output: 48, maxOutput: 60 }, { name: '2号机组', output: 45, maxOutput: 60 }, { name: '3号机组', output: 35, maxOutput: 60 }, { name: '4号机组', output: 40, maxOutput: 60 }],
    totalFlow: 346, totalPower: 168, estimatedLevel: 142.8,
  },
  {
    id: 'sch3', name: '方案C - 优先发电',
    scores: { floodSafety: 62, powerBenefit: 88, waterSupply: 72, ecologicalFlow: 60 },
    gates: [{ name: '1号闸门', opening: 40, flow: 84 }, { name: '2号闸门', opening: 30, flow: 63 }, { name: '3号闸门', opening: 20, flow: 42 }, { name: '溢洪道', opening: 0, flow: 0 }],
    generators: [{ name: '1号机组', output: 55, maxOutput: 60 }, { name: '2号机组', output: 52, maxOutput: 60 }, { name: '3号机组', output: 48, maxOutput: 60 }, { name: '4号机组', output: 50, maxOutput: 60 }],
    totalFlow: 189, totalPower: 205, estimatedLevel: 143.5,
  },
];

const scoreLabels = ['防洪安全', '发电效益', '供水保证', '生态基流'];
const scoreKeys = ['floodSafety', 'powerBenefit', 'waterSupply', 'ecologicalFlow'] as const;

export default function DispatchCompare() {
  const [loading, setLoading] = useState(true);
  const [schemes] = useState<Scheme[]>(mockSchemes);
  const [selectedIds, setSelectedIds] = useState<string[]>(['sch1', 'sch2']);

  useEffect(() => {
    fetch('/api/dispatch/schemes')
      .then((r) => r.json())
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const selectedSchemes = schemes.filter((s) => selectedIds.includes(s.id));

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((i) => i !== id);
      if (prev.length >= 3) return prev;
      return [...prev, id];
    });
  };

  const barChartOption = {
    backgroundColor: 'transparent',
    tooltip: { trigger: 'axis', backgroundColor: 'rgba(17,27,46,0.95)', borderColor: 'rgba(0,212,255,0.2)', textStyle: { color: '#8BB8E8', fontSize: 11 } },
    legend: { data: selectedSchemes.map((s) => s.name), textStyle: { color: '#8BB8E8', fontSize: 10 }, top: 0 },
    grid: { top: 35, right: 20, bottom: 25, left: 50 },
    xAxis: { type: 'category', data: scoreLabels, axisLabel: { color: '#8BB8E8', fontSize: 10 }, axisLine: { lineStyle: { color: 'rgba(0,212,255,0.2)' } } },
    yAxis: { type: 'value', max: 100, axisLabel: { color: '#8BB8E8', fontSize: 10 }, splitLine: { lineStyle: { color: 'rgba(0,212,255,0.06)' } } },
    series: selectedSchemes.map((s, idx) => ({
      name: s.name,
      type: 'bar',
      data: scoreKeys.map((k) => s.scores[k]),
      barWidth: '18%',
      itemStyle: { color: idx === 0 ? '#00D4FF' : idx === 1 ? '#00E676' : '#FF6B35', borderRadius: [3, 3, 0, 0] },
    })),
  };

  if (loading) return <div className="h-full flex items-center justify-center text-lightblue/30">加载中...</div>;

  return (
    <div className="h-full flex flex-col gap-4 animate-fade-in-up">
      <div className="flex items-center justify-between">
        <h2 className="font-orbitron text-cyan text-sm tracking-wider">方案比选</h2>
      </div>

      <div className="flex gap-2">
        {schemes.map((s) => (
          <button
            key={s.id}
            onClick={() => toggleSelect(s.id)}
            className={`px-3 py-1.5 rounded text-xs transition-colors border ${
              selectedIds.includes(s.id)
                ? 'bg-cyan/15 text-cyan border-cyan/30'
                : 'text-lightblue/40 border-lightblue/10 hover:text-lightblue/60'
            }`}
          >
            {s.name}
          </button>
        ))}
        <span className="text-[10px] text-lightblue/30 self-center ml-2">最多选择3个方案对比</span>
      </div>

      <div className="flex-1 grid grid-cols-[1fr_1fr] gap-4 min-h-0 overflow-y-auto">
        {/* Bar chart comparison */}
        <div className="panel p-4">
          <h3 className="text-xs text-lightblue/50 uppercase tracking-wider font-orbitron mb-2">评分对比</h3>
          <ReactECharts option={barChartOption} style={{ height: '300px' }} />
        </div>

        {/* Side by side detail */}
        <div className="panel p-4 overflow-y-auto">
          <h3 className="text-xs text-lightblue/50 uppercase tracking-wider font-orbitron mb-3">详细对比</h3>
          <div className="space-y-4">
            {selectedSchemes.map((s, idx) => {
              const schemeColor = idx === 0 ? 'cyan' : idx === 1 ? 'green' : 'orange';
              return (
                <div key={s.id} className={`p-3 rounded border border-${schemeColor}/20 bg-${schemeColor}/5`}>
                  <div className={`text-sm font-orbitron text-${schemeColor} mb-2`}>{s.name}</div>
                  <div className="grid grid-cols-3 gap-2 text-xs mb-2">
                    <div><span className="text-lightblue/40">总泄流量</span><div className="font-mono text-lightblue/80">{s.totalFlow} m³/s</div></div>
                    <div><span className="text-lightblue/40">总发电</span><div className="font-mono text-lightblue/80">{s.totalPower} MW</div></div>
                    <div><span className="text-lightblue/40">预估水位</span><div className="font-mono text-lightblue/80">{s.estimatedLevel} m</div></div>
                  </div>
                  <div className="space-y-1">
                    {s.gates.map((g) => (
                      <div key={g.name} className="flex items-center gap-2 text-[10px]">
                        <span className="text-lightblue/40 w-16">{g.name}</span>
                        <div className="flex-1 h-2 rounded-full bg-navy overflow-hidden">
                          <div className={`h-full rounded-full bg-${schemeColor}/60`} style={{ width: `${g.opening}%` }} />
                        </div>
                        <span className="font-mono text-lightblue/60 w-12 text-right">{g.opening}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
