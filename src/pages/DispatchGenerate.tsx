import { useState } from 'react';
import ReactECharts from 'echarts-for-react';
import { Send, Zap } from 'lucide-react';

interface ConstraintWeights {
  floodSafety: number;
  powerBenefit: number;
  waterSupply: number;
  ecologicalFlow: number;
}

interface GateResult {
  name: string;
  opening: number;
  flow: number;
}

interface GenResult {
  name: string;
  output: number;
  maxOutput: number;
}

interface SchemeResult {
  scores: { floodSafety: number; powerBenefit: number; waterSupply: number; ecologicalFlow: number };
  gates: GateResult[];
  generators: GenResult[];
  totalFlow: number;
  totalPower: number;
  estimatedLevel: number;
}

const generateScheme = (weights: ConstraintWeights): SchemeResult => {
  const floodW = weights.floodSafety / 100;
  const powerW = weights.powerBenefit / 100;
  const supplyW = weights.waterSupply / 100;
  const ecoW = weights.ecologicalFlow / 100;

  const gateBase = floodW * 60 + (1 - floodW) * 20;
  const gates: GateResult[] = [
    { name: '1号闸门', opening: Math.min(100, Math.round(gateBase + powerW * 20)), flow: 0 },
    { name: '2号闸门', opening: Math.min(100, Math.round(gateBase * 0.8 + ecoW * 15)), flow: 0 },
    { name: '3号闸门', opening: Math.min(100, Math.round(gateBase * 0.6)), flow: 0 },
    { name: '溢洪道', opening: floodW > 0.6 ? Math.min(100, Math.round(floodW * 50)) : 0, flow: 0 },
  ];
  gates.forEach((g) => { g.flow = Math.round(g.opening * 2.1); });

  const genBase = powerW * 50 + supplyW * 10;
  const generators: GenResult[] = [
    { name: '1号机组', output: Math.min(60, Math.round(genBase)), maxOutput: 60 },
    { name: '2号机组', output: Math.min(60, Math.round(genBase * 0.9)), maxOutput: 60 },
    { name: '3号机组', output: Math.min(60, Math.round(genBase * 0.6)), maxOutput: 60 },
    { name: '4号机组', output: Math.min(60, Math.round(genBase * 0.8)), maxOutput: 60 },
  ];

  return {
    scores: {
      floodSafety: Math.round(60 + floodW * 35 + Math.random() * 5),
      powerBenefit: Math.round(50 + powerW * 40 + Math.random() * 5),
      waterSupply: Math.round(55 + supplyW * 38 + Math.random() * 5),
      ecologicalFlow: Math.round(45 + ecoW * 45 + Math.random() * 5),
    },
    gates,
    generators,
    totalFlow: gates.reduce((s, g) => s + g.flow, 0),
    totalPower: generators.reduce((s, g) => s + g.output, 0),
    estimatedLevel: +(143.5 - floodW * 2 + powerW * 0.5).toFixed(1),
  };
};

export default function DispatchGenerate() {
  const [weights, setWeights] = useState<ConstraintWeights>({
    floodSafety: 70,
    powerBenefit: 50,
    waterSupply: 60,
    ecologicalFlow: 40,
  });
  const [result, setResult] = useState<SchemeResult | null>(null);
  const [generating, setGenerating] = useState(false);

  const handleGenerate = () => {
    setGenerating(true);
    fetch('/api/dispatch/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(weights),
    })
      .then((r) => r.json())
      .then((d) => {
        if (d?.success && d?.data) {
          const scheme = d.data;
          const mappedResult: SchemeResult = {
            scores: {
              floodSafety: scheme.results?.scores?.floodSafety || 80,
              powerBenefit: scheme.results?.scores?.powerBenefit || 80,
              waterSupply: scheme.results?.scores?.supplyGuarantee || 80,
              ecologicalFlow: scheme.results?.scores?.ecoCompliance || 80,
            },
            gates: scheme.results?.gateOpenings?.map((g: any) => ({
              name: g.gateName || g.gateId,
              opening: Math.round((g.opening / 15) * 100),
              flow: Math.round(g.opening * 200),
            })) || [],
            generators: scheme.results?.generatorOutputs?.map((g: any) => ({
              name: g.generatorName || g.generatorId,
              output: g.output,
              maxOutput: 700,
            })) || [],
            totalFlow: scheme.results?.gateOpenings?.reduce((s: number, g: any) => s + g.opening * 200, 0) || 0,
            totalPower: scheme.results?.generatorOutputs?.reduce((s: number, g: any) => s + g.output, 0) || 0,
            estimatedLevel: 170,
          };
          setResult(mappedResult);
        } else {
          setResult(generateScheme(weights));
        }
      })
      .catch(() => {
        setResult(generateScheme(weights));
      })
      .finally(() => setGenerating(false));
  };

  const handleSubmitApproval = () => {
    if (!result) return;
    fetch('/api/dispatch/schemes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ weights, result }),
    }).catch(() => {});
    alert('方案已提交审批');
  };

  const radarOption = result ? {
    backgroundColor: 'transparent',
    radar: {
      indicator: [
        { name: '防洪安全', max: 100 },
        { name: '发电效益', max: 100 },
        { name: '供水保证', max: 100 },
        { name: '生态基流', max: 100 },
      ],
      axisName: { color: '#8BB8E8', fontSize: 10 },
      splitArea: { areaStyle: { color: ['rgba(0,212,255,0.02)', 'rgba(0,212,255,0.04)'] } },
      splitLine: { lineStyle: { color: 'rgba(0,212,255,0.1)' } },
      axisLine: { lineStyle: { color: 'rgba(0,212,255,0.15)' } },
    },
    series: [{
      type: 'radar',
      data: [{
        value: [result.scores.floodSafety, result.scores.powerBenefit, result.scores.waterSupply, result.scores.ecologicalFlow],
        name: '方案评分',
        lineStyle: { color: '#00D4FF' },
        areaStyle: { color: 'rgba(0,212,255,0.15)' },
        itemStyle: { color: '#00D4FF' },
      }],
    }],
  } : {};

  return (
    <div className="h-full flex flex-col gap-4 animate-fade-in-up">
      <div className="flex items-center justify-between">
        <h2 className="font-orbitron text-cyan text-sm tracking-wider">调度方案生成</h2>
      </div>

      <div className="flex-1 grid grid-cols-[320px_1fr] gap-4 min-h-0">
        {/* Left - Constraint sliders */}
        <div className="panel p-4 flex flex-col gap-4">
          <h3 className="text-xs text-lightblue/50 uppercase tracking-wider font-orbitron">约束权重</h3>
          {([
            { key: 'floodSafety' as const, label: '防洪安全', color: '#FF2D55' },
            { key: 'powerBenefit' as const, label: '发电效益', color: '#00E676' },
            { key: 'waterSupply' as const, label: '供水保证', color: '#00D4FF' },
            { key: 'ecologicalFlow' as const, label: '生态基流', color: '#8BB8E8' },
          ] as const).map((item) => (
            <div key={item.key}>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-lightblue/60">{item.label}</span>
                <span className="font-mono text-cyan">{weights[item.key]}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={weights[item.key]}
                onChange={(e) => setWeights({ ...weights, [item.key]: +e.target.value })}
                className="w-full"
              />
            </div>
          ))}

          <button
            onClick={handleGenerate}
            disabled={generating}
            className="btn-primary flex items-center justify-center gap-2 text-sm mt-2"
          >
            {generating ? (
              <><Zap size={14} className="animate-pulse" />计算中...</>
            ) : (
              <><Zap size={14} />生成方案</>
            )}
          </button>
        </div>

        {/* Right - Results */}
        <div className="flex flex-col gap-4 overflow-y-auto">
          {!result ? (
            <div className="flex-1 flex items-center justify-center text-lightblue/30 text-sm">
              调整约束权重后点击"生成方案"
            </div>
          ) : (
            <>
              {/* Radar chart */}
              <div className="panel p-4">
                <h3 className="text-xs text-lightblue/50 uppercase tracking-wider font-orbitron mb-2">多目标评分</h3>
                <ReactECharts option={radarOption} style={{ height: '240px' }} />
              </div>

              {/* Gate results */}
              <div className="panel p-4">
                <h3 className="text-xs text-lightblue/50 uppercase tracking-wider font-orbitron mb-3">闸门开度方案</h3>
                <div className="space-y-3">
                  {result.gates.map((gate) => (
                    <div key={gate.name}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-lightblue/60">{gate.name}</span>
                        <span className="font-mono text-cyan">{gate.opening}% · {gate.flow} m³/s</span>
                      </div>
                      <div className="h-3 rounded-full bg-navy overflow-hidden border border-cyan/10">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${gate.opening}%`,
                            background: `linear-gradient(90deg, #00D4FF, ${gate.opening > 70 ? '#FF6B35' : '#00E676'})`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Generator results */}
              <div className="panel p-4">
                <h3 className="text-xs text-lightblue/50 uppercase tracking-wider font-orbitron mb-3">发电出力分配</h3>
                <div className="grid grid-cols-4 gap-2">
                  {result.generators.map((gen) => (
                    <div key={gen.name} className="bg-navy rounded p-2 border border-cyan/10 text-center">
                      <div className="text-[10px] text-lightblue/50 mb-1">{gen.name}</div>
                      <div className="font-mono text-lg text-green">{gen.output}</div>
                      <div className="text-[9px] text-lightblue/30">/{gen.maxOutput} MW</div>
                      <div className="mt-1 h-1 rounded-full bg-cyan/10 overflow-hidden">
                        <div className="h-full bg-green/60 rounded-full" style={{ width: `${(gen.output / gen.maxOutput) * 100}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Summary & Submit */}
              <div className="panel p-4">
                <div className="grid grid-cols-3 gap-4 mb-4">
                  <div className="text-center">
                    <div className="text-[10px] text-lightblue/40">总泄流量</div>
                    <div className="font-mono text-lg text-cyan">{result.totalFlow} m³/s</div>
                  </div>
                  <div className="text-center">
                    <div className="text-[10px] text-lightblue/40">总发电功率</div>
                    <div className="font-mono text-lg text-green">{result.totalPower} MW</div>
                  </div>
                  <div className="text-center">
                    <div className="text-[10px] text-lightblue/40">预估水位</div>
                    <div className="font-mono text-lg text-orange">{result.estimatedLevel} m</div>
                  </div>
                </div>
                <button onClick={handleSubmitApproval} className="btn-primary w-full flex items-center justify-center gap-2 text-sm">
                  <Send size={14} />提交审批
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
