import { useState, useEffect } from 'react';
import ReactECharts from 'echarts-for-react';
import { Maximize, Minimize } from 'lucide-react';

interface MetricData {
  name: string;
  value: number;
  min: number;
  max: number;
  unit: string;
  thresholds: { low: number; high: number; danger: number };
}

const mockMetrics: MetricData[] = [
  { name: '上游水位', value: 143.5, min: 120, max: 150, unit: 'm', thresholds: { low: 130, high: 144, danger: 146 } },
  { name: '下游水位', value: 32.8, min: 20, max: 45, unit: 'm', thresholds: { low: 25, high: 38, danger: 42 } },
  { name: '入库流量', value: 1280, min: 0, max: 2000, unit: 'm³/s', thresholds: { low: 200, high: 1200, danger: 1500 } },
  { name: '出库流量', value: 1150, min: 0, max: 2000, unit: 'm³/s', thresholds: { low: 100, high: 1000, danger: 1800 } },
  { name: '总发电功率', value: 135, min: 0, max: 300, unit: 'MW', thresholds: { low: 0, high: 200, danger: 250 } },
  { name: '坝体渗压', value: 0.35, min: 0, max: 1, unit: 'MPa', thresholds: { low: 0, high: 0.5, danger: 0.8 } },
];

const stationTabs = ['上游水文站', '下游水文站', '入库水文站', '库区雨量站01', '库区雨量站02'];

export default function MonitoringDashboard() {
  const [loading, setLoading] = useState(true);
  const [fullScreen, setFullScreen] = useState(false);
  const [activeStation, setActiveStation] = useState('上游水文站');
  const [metrics, setMetrics] = useState<MetricData[]>(mockMetrics);

  useEffect(() => {
    fetch('/api/monitoring/latest')
      .then((r) => r.json())
      .then((d) => {
        if (d?.success && d?.data) {
          const stations = d.data;
          const upstream = stations.find((s: any) => s.stationType === 'hydrological' && s.upstreamDownstream === 'upstream');
          const downstream = stations.find((s: any) => s.stationType === 'hydrological' && s.upstreamDownstream === 'downstream');
          const rainfall = stations.filter((s: any) => s.stationType === 'rainfall');
          
          if (upstream || downstream) {
            const newMetrics: MetricData[] = [
              { 
                name: '上游水位', 
                value: upstream?.simulated?.waterLevel || upstream?.latest?.waterLevel || 168, 
                min: 140, max: 180, unit: 'm', 
                thresholds: { low: 150, high: upstream?.thresholds?.warning || 170, danger: upstream?.thresholds?.emergency || 175 } 
              },
              { 
                name: '下游水位', 
                value: downstream?.simulated?.waterLevel || downstream?.latest?.waterLevel || 52, 
                min: 30, max: 60, unit: 'm', 
                thresholds: { low: 35, high: downstream?.thresholds?.warning || 52, danger: downstream?.thresholds?.emergency || 54 } 
              },
              { 
                name: '入库流量', 
                value: upstream?.simulated?.flowRate || upstream?.latest?.flowRate || 20000, 
                min: 0, max: 40000, unit: 'm³/s', 
                thresholds: { low: 3000, high: 25000, danger: 35000 } 
              },
              { 
                name: '出库流量', 
                value: downstream?.simulated?.flowRate || downstream?.latest?.flowRate || 18000, 
                min: 0, max: 40000, unit: 'm³/s', 
                thresholds: { low: 2000, high: 25000, danger: 35000 } 
              },
              { 
                name: '总发电功率', 
                value: upstream?.simulated?.generatorOutput || upstream?.latest?.generatorOutput || 2500, 
                min: 0, max: 4200, unit: 'MW', 
                thresholds: { low: 500, high: 3500, danger: 4000 } 
              },
              { 
                name: '累计降雨量', 
                value: rainfall.reduce((sum: number, r: any) => sum + (r?.simulated?.rainfall || r?.latest?.rainfall || 0), 0), 
                min: 0, max: 200, unit: 'mm', 
                thresholds: { low: 10, high: 80, danger: 150 } 
              },
            ];
            setMetrics(newMetrics);
          }
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const getGaugeColor = (value: number, t: MetricData['thresholds']) => {
    if (value >= t.danger) return '#FF2D55';
    if (value >= t.high) return '#FF6B35';
    if (value <= t.low) return '#FF6B35';
    return '#00E676';
  };

  const gaugeOptions = metrics.map((m) => ({
    backgroundColor: 'transparent',
    series: [{
      type: 'gauge',
      startAngle: 210,
      endAngle: -30,
      min: m.min,
      max: m.max,
      progress: { show: true, width: 10, itemStyle: { color: getGaugeColor(m.value, m.thresholds) } },
      axisLine: { lineStyle: { width: 10, color: [[1, 'rgba(0,212,255,0.1)']] } },
      axisTick: { show: false },
      splitLine: { distance: -10, length: 6, lineStyle: { color: 'rgba(0,212,255,0.15)', width: 1 } },
      axisLabel: { distance: 14, color: '#8BB8E8', fontSize: 8 },
      pointer: { length: '55%', width: 3, itemStyle: { color: getGaugeColor(m.value, m.thresholds) } },
      anchor: { show: true, size: 8, itemStyle: { color: '#0A1628', borderColor: getGaugeColor(m.value, m.thresholds), borderWidth: 2 } },
      title: { offsetCenter: [0, '70%'], color: '#8BB8E8', fontSize: 10 },
      detail: { valueAnimation: true, offsetCenter: [0, '45%'], color: getGaugeColor(m.value, m.thresholds), fontSize: 16, fontWeight: 'bold', fontFamily: 'JetBrains Mono', formatter: `{value}${m.unit}` },
      data: [{ value: m.value, name: m.name }],
    }],
  }));

  const timeSeriesData = Array.from({ length: 48 }, (_, i) => {
    const h = Math.floor(i / 2);
    const m = i % 2 === 0 ? '00' : '30';
    return `${String(h).padStart(2, '0')}:${m}`;
  });

  const waterLevelData = timeSeriesData.map(() => +(140 + Math.random() * 4).toFixed(1));
  const flowData = timeSeriesData.map(() => Math.round(800 + Math.random() * 600));

  const timeSeriesOption = {
    backgroundColor: 'transparent',
    tooltip: { trigger: 'axis', backgroundColor: 'rgba(17,27,46,0.95)', borderColor: 'rgba(0,212,255,0.2)', textStyle: { color: '#8BB8E8', fontSize: 11 } },
    legend: { data: ['水位', '流量'], textStyle: { color: '#8BB8E8', fontSize: 10 }, top: 0 },
    grid: { top: 30, right: 50, bottom: 25, left: 50 },
    xAxis: { type: 'category', data: timeSeriesData, axisLabel: { color: '#8BB8E8', fontSize: 9, interval: 5 }, axisLine: { lineStyle: { color: 'rgba(0,212,255,0.2)' } } },
    yAxis: [
      { type: 'value', name: '水位(m)', nameTextStyle: { color: '#8BB8E8', fontSize: 9 }, axisLabel: { color: '#8BB8E8', fontSize: 9 }, splitLine: { lineStyle: { color: 'rgba(0,212,255,0.06)' } } },
      { type: 'value', name: '流量(m³/s)', nameTextStyle: { color: '#8BB8E8', fontSize: 9 }, axisLabel: { color: '#8BB8E8', fontSize: 9 }, splitLine: { show: false } },
    ],
    series: [
      {
        name: '水位', type: 'line', data: waterLevelData, smooth: true, symbol: 'none', lineStyle: { color: '#00D4FF', width: 1.5 },
        areaStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: 'rgba(0,212,255,0.15)' }, { offset: 1, color: 'rgba(0,212,255,0)' }] } },
        markLine: { data: [{ yAxis: 144, lineStyle: { color: '#FF6B35', type: 'dashed' }, label: { formatter: '警戒', color: '#FF6B35', fontSize: 9 } }, { yAxis: 146, lineStyle: { color: '#FF2D55', type: 'dashed' }, label: { formatter: '危险', color: '#FF2D55', fontSize: 9 } }] },
      },
      {
        name: '流量', type: 'line', yAxisIndex: 1, data: flowData, smooth: true, symbol: 'none', lineStyle: { color: '#00E676', width: 1.5 },
        areaStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: 'rgba(0,230,118,0.1)' }, { offset: 1, color: 'rgba(0,230,118,0)' }] } },
      },
    ],
  };

  if (loading) return <div className="h-full flex items-center justify-center text-lightblue/30">加载中...</div>;

  const content = (
    <div className="h-full flex flex-col gap-4 animate-fade-in-up">
      <div className="flex items-center justify-between">
        <h2 className="font-orbitron text-cyan text-sm tracking-wider">实时监测</h2>
        <button onClick={() => setFullScreen(!fullScreen)} className="text-lightblue/40 hover:text-cyan transition-colors">
          {fullScreen ? <Minimize size={16} /> : <Maximize size={16} />}
        </button>
      </div>

      <div className="flex gap-1">
        {stationTabs.map((s) => (
          <button key={s} onClick={() => setActiveStation(s)} className={`px-2.5 py-1 rounded text-[10px] transition-colors ${activeStation === s ? 'bg-cyan/15 text-cyan border border-cyan/30' : 'text-lightblue/40 border border-transparent'}`}>{s}</button>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-3">
        {gaugeOptions.map((opt, i) => (
          <div key={i} className="panel p-2">
            <ReactECharts option={opt} style={{ height: '160px' }} />
          </div>
        ))}
      </div>

      <div className="panel p-4 flex-1 min-h-0">
        <h3 className="text-xs text-lightblue/50 uppercase tracking-wider font-orbitron mb-2">时序趋势 - {activeStation}</h3>
        <ReactECharts option={timeSeriesOption} style={{ height: '280px' }} />
      </div>
    </div>
  );

  if (fullScreen) {
    return <div className="fixed inset-0 z-50 bg-navy p-4">{content}</div>;
  }
  return content;
}
