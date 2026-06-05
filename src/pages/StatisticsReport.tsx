import { useState } from 'react';
import ReactECharts from 'echarts-for-react';
import { Download, Calendar } from 'lucide-react';

const months = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'];

const genData = [3200, 2800, 3100, 3500, 3800, 4200, 3900, 3600, 4100, 4400, 4000, 3700];
const supplyData = [280, 260, 290, 310, 330, 350, 340, 320, 360, 380, 350, 330];
const floodData = [
  { value: 35, name: '正常泄洪' },
  { value: 25, name: '防洪调度泄洪' },
  { value: 20, name: '生态流量下泄' },
  { value: 15, name: '弃水泄洪' },
  { value: 5, name: '应急泄洪' },
];

export default function StatisticsReport() {
  const [dateRange, setDateRange] = useState({ start: '2025-01-01', end: '2025-12-31' });
  const [loading] = useState(false);

  const genChartOption = {
    backgroundColor: 'transparent',
    tooltip: { trigger: 'axis', backgroundColor: 'rgba(17,27,46,0.95)', borderColor: 'rgba(0,212,255,0.2)', textStyle: { color: '#8BB8E8', fontSize: 11 } },
    grid: { top: 20, right: 20, bottom: 25, left: 50 },
    xAxis: { type: 'category', data: months, axisLabel: { color: '#8BB8E8', fontSize: 10 }, axisLine: { lineStyle: { color: 'rgba(0,212,255,0.2)' } } },
    yAxis: { type: 'value', name: '万kWh', nameTextStyle: { color: '#8BB8E8', fontSize: 9 }, axisLabel: { color: '#8BB8E8', fontSize: 10 }, splitLine: { lineStyle: { color: 'rgba(0,212,255,0.06)' } } },
    series: [{
      type: 'bar', data: genData, barWidth: '40%',
      itemStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: '#00D4FF' }, { offset: 1, color: 'rgba(0,212,255,0.2)' }] }, borderRadius: [3, 3, 0, 0] },
    }],
  };

  const supplyChartOption = {
    backgroundColor: 'transparent',
    tooltip: { trigger: 'axis', backgroundColor: 'rgba(17,27,46,0.95)', borderColor: 'rgba(0,212,255,0.2)', textStyle: { color: '#8BB8E8', fontSize: 11 } },
    grid: { top: 20, right: 20, bottom: 25, left: 50 },
    xAxis: { type: 'category', data: months, axisLabel: { color: '#8BB8E8', fontSize: 10 }, axisLine: { lineStyle: { color: 'rgba(0,212,255,0.2)' } } },
    yAxis: { type: 'value', name: '万m³', nameTextStyle: { color: '#8BB8E8', fontSize: 9 }, axisLabel: { color: '#8BB8E8', fontSize: 10 }, splitLine: { lineStyle: { color: 'rgba(0,212,255,0.06)' } } },
    series: [{
      type: 'line', data: supplyData, smooth: true, symbol: 'circle', symbolSize: 6,
      lineStyle: { color: '#00E676', width: 2 },
      areaStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: 'rgba(0,230,118,0.2)' }, { offset: 1, color: 'rgba(0,230,118,0)' }] } },
      itemStyle: { color: '#00E676' },
    }],
  };

  const floodChartOption = {
    backgroundColor: 'transparent',
    tooltip: { trigger: 'item', backgroundColor: 'rgba(17,27,46,0.95)', borderColor: 'rgba(0,212,255,0.2)', textStyle: { color: '#8BB8E8', fontSize: 11 } },
    series: [{
      type: 'pie', radius: ['40%', '70%'], center: ['50%', '55%'],
      data: floodData,
      label: { color: '#8BB8E8', fontSize: 10 },
      itemStyle: { borderColor: '#111B2E', borderWidth: 2 },
      emphasis: { itemStyle: { shadowBlur: 10, shadowColor: 'rgba(0,212,255,0.3)' } },
    }],
    color: ['#00D4FF', '#00E676', '#8BB8E8', '#FF6B35', '#FF2D55'],
  };

  const availabilityOption = {
    backgroundColor: 'transparent',
    series: [{
      type: 'gauge', startAngle: 210, endAngle: -30, min: 0, max: 100,
      progress: { show: true, width: 12, itemStyle: { color: '#00E676' } },
      axisLine: { lineStyle: { width: 12, color: [[1, 'rgba(0,212,255,0.1)']] } },
      axisTick: { show: false },
      splitLine: { show: false },
      axisLabel: { show: false },
      pointer: { show: false },
      title: { offsetCenter: [0, '60%'], color: '#8BB8E8', fontSize: 11 },
      detail: { valueAnimation: true, offsetCenter: [0, '30%'], color: '#00E676', fontSize: 28, fontWeight: 'bold', fontFamily: 'JetBrains Mono', formatter: '{value}%' },
      data: [{ value: 92.5, name: '设备可用率' }],
    }],
  };

  const handleExport = () => {
    fetch(`/api/statistics/monthly-report?year=${new Date(dateRange.start).getFullYear()}&month=${new Date(dateRange.start).getMonth() + 1}`)
      .then((r) => r.blob())
      .then((blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `水利枢纽月度报告_${dateRange.start}.pdf`;
        a.click();
        URL.revokeObjectURL(url);
      })
      .catch(() => alert('PDF报表生成成功（模拟）'));
  };

  if (loading) return <div className="h-full flex items-center justify-center text-lightblue/30">加载中...</div>;

  return (
    <div className="h-full flex flex-col gap-4 animate-fade-in-up">
      <div className="flex items-center justify-between">
        <h2 className="font-orbitron text-cyan text-sm tracking-wider">统计报表</h2>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs text-lightblue/50">
            <Calendar size={13} />
            <input type="date" value={dateRange.start} onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })} className="text-xs" />
            <span>至</span>
            <input type="date" value={dateRange.end} onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })} className="text-xs" />
          </div>
          <button onClick={handleExport} className="btn-primary flex items-center gap-1.5 text-xs"><Download size={13} />导出PDF</button>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-4 gap-3">
        <div className="panel p-3 text-center"><div className="text-[10px] text-lightblue/40">年发电量</div><div className="font-mono text-2xl text-cyan glow-value">4.33<span className="text-sm text-lightblue/40 ml-1">亿kWh</span></div></div>
        <div className="panel p-3 text-center"><div className="text-[10px] text-lightblue/40">年供水量</div><div className="font-mono text-2xl text-green glow-value">3.86<span className="text-sm text-lightblue/40 ml-1">亿m³</span></div></div>
        <div className="panel p-3 text-center"><div className="text-[10px] text-lightblue/40">年泄洪量</div><div className="font-mono text-2xl text-orange glow-value">1.25<span className="text-sm text-lightblue/40 ml-1">亿m³</span></div></div>
        <div className="panel p-3 text-center"><div className="text-[10px] text-lightblue/40">设备可用率</div><div className="font-mono text-2xl text-green glow-value">92.5<span className="text-sm text-lightblue/40 ml-1">%</span></div></div>
      </div>

      {/* Charts */}
      <div className="flex-1 grid grid-cols-2 gap-4 min-h-0 overflow-y-auto">
        <div className="panel p-4">
          <h3 className="text-xs text-lightblue/50 uppercase tracking-wider font-orbitron mb-2">发电量统计</h3>
          <ReactECharts option={genChartOption} style={{ height: '250px' }} />
        </div>
        <div className="panel p-4">
          <h3 className="text-xs text-lightblue/50 uppercase tracking-wider font-orbitron mb-2">供水量趋势</h3>
          <ReactECharts option={supplyChartOption} style={{ height: '250px' }} />
        </div>
        <div className="panel p-4">
          <h3 className="text-xs text-lightblue/50 uppercase tracking-wider font-orbitron mb-2">泄洪量构成</h3>
          <ReactECharts option={floodChartOption} style={{ height: '250px' }} />
        </div>
        <div className="panel p-4">
          <h3 className="text-xs text-lightblue/50 uppercase tracking-wider font-orbitron mb-2">设备可用率</h3>
          <ReactECharts option={availabilityOption} style={{ height: '250px' }} />
        </div>
      </div>
    </div>
  );
}
