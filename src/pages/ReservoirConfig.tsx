import { useState, useEffect } from 'react';
import ReactECharts from 'echarts-for-react';
import { Save, RotateCcw } from 'lucide-react';

interface ReservoirData {
  id: string;
  name: string;
  totalCapacity: number;
  floodControlCapacity: number;
  normalLevel: number;
  floodLevel: number;
  deadLevel: number;
  currentLevel: number;
  capacityCurve: { level: number; capacity: number }[];
}

const defaultData: ReservoirData = {
  id: 'res-001',
  name: '青龙山水库',
  totalCapacity: 16.0,
  floodControlCapacity: 5.2,
  normalLevel: 144.0,
  floodLevel: 146.5,
  deadLevel: 125.0,
  currentLevel: 143.5,
  capacityCurve: [
    { level: 125, capacity: 0.8 },
    { level: 128, capacity: 1.5 },
    { level: 130, capacity: 2.3 },
    { level: 132, capacity: 3.2 },
    { level: 134, capacity: 4.5 },
    { level: 136, capacity: 5.8 },
    { level: 138, capacity: 7.2 },
    { level: 140, capacity: 9.0 },
    { level: 142, capacity: 11.0 },
    { level: 144, capacity: 13.2 },
    { level: 146, capacity: 15.5 },
    { level: 146.5, capacity: 16.0 },
  ],
};

export default function ReservoirConfig() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<ReservoirData>(defaultData);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    fetch('/api/reservoirs')
      .then((r) => r.json())
      .then((d) => { if (d?.length) setData(d[0]); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleSave = () => {
    fetch('/api/reservoirs/' + data.id, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).catch(() => {});
    setEditing(false);
  };

  const gaugePercent = ((data.currentLevel - data.deadLevel) / (data.floodLevel - data.deadLevel)) * 100;

  const capacityChartOption = {
    backgroundColor: 'transparent',
    grid: { top: 30, right: 30, bottom: 30, left: 50 },
    xAxis: { type: 'category', data: data.capacityCurve.map((p) => p.level), axisLabel: { color: '#8BB8E8', fontSize: 10 }, axisLine: { lineStyle: { color: 'rgba(0,212,255,0.2)' } }, name: '水位(m)', nameTextStyle: { color: '#8BB8E8', fontSize: 10 } },
    yAxis: { type: 'value', axisLabel: { color: '#8BB8E8', fontSize: 10 }, axisLine: { lineStyle: { color: 'rgba(0,212,255,0.2)' } }, splitLine: { lineStyle: { color: 'rgba(0,212,255,0.06)' } }, name: '库容(亿m³)', nameTextStyle: { color: '#8BB8E8', fontSize: 10 } },
    series: [{
      type: 'line',
      data: data.capacityCurve.map((p) => p.capacity),
      smooth: true,
      lineStyle: { color: '#00D4FF', width: 2 },
      areaStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: 'rgba(0,212,255,0.25)' }, { offset: 1, color: 'rgba(0,212,255,0)' }] } },
      symbol: 'circle',
      symbolSize: 6,
      itemStyle: { color: '#00D4FF', borderColor: '#0A1628', borderWidth: 2 },
      markLine: {
        silent: true,
        data: [
          { yAxis: data.normalLevel, lineStyle: { color: '#00E676', type: 'dashed' }, label: { formatter: '正常蓄水位', color: '#00E676', fontSize: 9 } },
          { yAxis: data.floodLevel, lineStyle: { color: '#FF2D55', type: 'dashed' }, label: { formatter: '防洪高水位', color: '#FF2D55', fontSize: 9 } },
        ],
      },
    }],
    tooltip: { trigger: 'axis', backgroundColor: 'rgba(17,27,46,0.95)', borderColor: 'rgba(0,212,255,0.2)', textStyle: { color: '#8BB8E8', fontSize: 11 } },
  };

  if (loading) {
    return <div className="h-full flex items-center justify-center text-lightblue/30">加载中...</div>;
  }

  return (
    <div className="h-full flex flex-col gap-4 animate-fade-in-up">
      <div className="flex items-center justify-between">
        <h2 className="font-orbitron text-cyan text-sm tracking-wider">水库配置</h2>
        <div className="flex gap-2">
          {editing ? (
            <>
              <button onClick={handleSave} className="btn-primary flex items-center gap-1.5 text-xs"><Save size={13} />保存</button>
              <button onClick={() => { setData(defaultData); setEditing(false); }} className="btn-danger flex items-center gap-1.5 text-xs"><RotateCcw size={13} />取消</button>
            </>
          ) : (
            <button onClick={() => setEditing(true)} className="btn-primary text-xs">编辑</button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-[1fr_1fr] gap-4 flex-1 min-h-0">
        {/* Left - Form & Gauge */}
        <div className="flex flex-col gap-4">
          <div className="panel p-4">
            <h3 className="text-xs text-lightblue/50 uppercase tracking-wider mb-3 font-orbitron">基本信息</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] text-lightblue/40 block mb-1">水库名称</label>
                <input type="text" value={data.name} disabled={!editing} onChange={(e) => setData({ ...data, name: e.target.value })} className="w-full text-sm" />
              </div>
              <div>
                <label className="text-[10px] text-lightblue/40 block mb-1">总库容 (亿m³)</label>
                <input type="number" value={data.totalCapacity} disabled={!editing} onChange={(e) => setData({ ...data, totalCapacity: +e.target.value })} className="w-full text-sm" />
              </div>
              <div>
                <label className="text-[10px] text-lightblue/40 block mb-1">防洪库容 (亿m³)</label>
                <input type="number" value={data.floodControlCapacity} disabled={!editing} onChange={(e) => setData({ ...data, floodControlCapacity: +e.target.value })} className="w-full text-sm" />
              </div>
              <div>
                <label className="text-[10px] text-lightblue/40 block mb-1">当前水位 (m)</label>
                <input type="number" value={data.currentLevel} disabled className="w-full text-sm" />
              </div>
            </div>
          </div>

          <div className="panel p-4">
            <h3 className="text-xs text-lightblue/50 uppercase tracking-wider mb-3 font-orbitron">特征水位</h3>
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center">
                <div className="text-[10px] text-lightblue/40 mb-1">死水位</div>
                <div className="font-mono text-lg text-lightblue/60">{data.deadLevel}m</div>
              </div>
              <div className="text-center">
                <div className="text-[10px] text-lightblue/40 mb-1">正常蓄水位</div>
                <div className="font-mono text-lg text-green">{data.normalLevel}m</div>
              </div>
              <div className="text-center">
                <div className="text-[10px] text-lightblue/40 mb-1">防洪高水位</div>
                <div className="font-mono text-lg text-red">{data.floodLevel}m</div>
              </div>
            </div>

            {/* Visual gauge */}
            <div className="mt-4">
              <div className="h-8 rounded-full bg-navy relative overflow-hidden border border-cyan/10">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${gaugePercent}%`,
                    background: `linear-gradient(90deg, #0066AA 0%, ${gaugePercent > 85 ? '#FF2D55' : gaugePercent > 70 ? '#FF6B35' : '#00D4FF'} 100%)`,
                  }}
                />
                <div
                  className="absolute top-0 h-full w-0.5 bg-green"
                  style={{ left: `${((data.normalLevel - data.deadLevel) / (data.floodLevel - data.deadLevel)) * 100}%` }}
                />
                <div
                  className="absolute top-0 h-full w-0.5 bg-red"
                  style={{ left: '100%' }}
                />
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="font-mono text-xs text-white/90 drop-shadow">{data.currentLevel}m</span>
                </div>
              </div>
              <div className="flex justify-between mt-1 text-[9px] text-lightblue/30">
                <span>{data.deadLevel}m</span>
                <span className="text-green">{data.normalLevel}m</span>
                <span className="text-red">{data.floodLevel}m</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right - Capacity curve chart */}
        <div className="panel p-4 flex flex-col">
          <h3 className="text-xs text-lightblue/50 uppercase tracking-wider mb-2 font-orbitron">库容曲线</h3>
          <div className="flex-1 min-h-0">
            <ReactECharts option={capacityChartOption} style={{ height: '100%' }} />
          </div>
        </div>
      </div>
    </div>
  );
}
