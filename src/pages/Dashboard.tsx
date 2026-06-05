import { useState, useEffect, Suspense } from 'react';
import { useNavigate } from 'react-router-dom';
import { Droplets, Wind, CloudRain, Zap, AlertTriangle, DoorOpen, Factory } from 'lucide-react';
import RealtimeCard from '@/components/RealtimeCard';
import AlarmBadge from '@/components/AlarmBadge';
import StatusBadge from '@/components/StatusBadge';
import ThreeScene from '@/components/ThreeScene';
import { useAppStore } from '@/stores/appStore';

interface AlarmItem {
  id: string;
  level: 'red' | 'orange' | 'yellow';
  message: string;
  time: string;
  source: string;
  confirmed: boolean;
}

interface GateStatus {
  id: string;
  name: string;
  opening: number;
  status: 'running' | 'stopped' | 'maintenance' | 'fault';
}

interface GenStatus {
  id: string;
  name: string;
  output: number;
  maxOutput: number;
  status: 'running' | 'stopped' | 'maintenance' | 'fault';
}

const mockAlarms: AlarmItem[] = [
  { id: 'a1', level: 'red', message: '上游水位超过警戒线 145.2m', time: '14:32:05', source: '水位站01', confirmed: false },
  { id: 'a2', level: 'orange', message: '3号机组轴承温度偏高 78.5°C', time: '14:28:11', source: '3号机组', confirmed: false },
  { id: 'a3', level: 'orange', message: '2号闸门液压系统压力异常', time: '14:15:30', source: '2号闸门', confirmed: false },
  { id: 'a4', level: 'yellow', message: '降雨量持续增大 25mm/h', time: '13:55:22', source: '雨量站03', confirmed: true },
  { id: 'a5', level: 'yellow', message: '下游河道水位上涨较快', time: '13:42:18', source: '水位站03', confirmed: true },
  { id: 'a6', level: 'orange', message: '1号闸门开度传感器通信中断', time: '13:30:05', source: '1号闸门', confirmed: true },
  { id: 'a7', level: 'red', message: '大坝渗压计读数异常', time: '12:58:43', source: '渗压计A3', confirmed: true },
  { id: 'a8', level: 'yellow', message: '库区风速达到6级', time: '12:40:11', source: '气象站', confirmed: true },
];

const mockGates: GateStatus[] = [
  { id: 'g1', name: '1号闸门', opening: 75, status: 'running' },
  { id: 'g2', name: '2号闸门', opening: 50, status: 'running' },
  { id: 'g3', name: '3号闸门', opening: 100, status: 'running' },
  { id: 'g4', name: '4号闸门', opening: 0, status: 'stopped' },
  { id: 'g5', name: '溢洪道1', opening: 30, status: 'running' },
  { id: 'g6', name: '溢洪道2', opening: 0, status: 'maintenance' },
];

const mockGens: GenStatus[] = [
  { id: 'gen1', name: '1号机组', output: 45, maxOutput: 60, status: 'running' },
  { id: 'gen2', name: '2号机组', output: 38, maxOutput: 60, status: 'running' },
  { id: 'gen3', name: '3号机组', output: 0, maxOutput: 60, status: 'stopped' },
  { id: 'gen4', name: '4号机组', output: 52, maxOutput: 60, status: 'running' },
];

export default function Dashboard() {
  const navigate = useNavigate();
  const { setAlarmCount } = useAppStore();
  const [loading, setLoading] = useState(true);
  const [waterLevel, setWaterLevel] = useState(143.5);
  const [flowRate, setFlowRate] = useState(1280);
  const [rainfall, setRainfall] = useState(25);
  const [powerOutput, setPowerOutput] = useState(135);
  const [alarms, setAlarms] = useState<AlarmItem[]>(mockAlarms);

  const waterSpark = [141.2, 141.8, 142.3, 142.1, 142.8, 143.0, 143.2, 143.5];
  const flowSpark = [1100, 1150, 1200, 1180, 1240, 1260, 1280, 1280];
  const rainSpark = [5, 8, 12, 15, 18, 22, 25, 25];
  const powerSpark = [120, 125, 128, 130, 132, 133, 135, 135];

  useEffect(() => {
    fetch('/api/monitoring/alarms')
      .then((r) => r.json())
      .then((d) => {
        if (d?.success && d?.data && d.data.length > 0) {
          const mapped = d.data.map((a: any) => ({
            id: a.id,
            level: a.level,
            message: a.message,
            time: new Date(a.createdAt).toLocaleTimeString('zh-CN', { hour12: false }),
            source: a.stationName || '系统',
            confirmed: a.status === 'confirmed' || a.status === 'resolved',
          }));
          setAlarms(mapped);
          setAlarmCount(mapped.filter((a: AlarmItem) => !a.confirmed).length);
        } else {
          setAlarmCount(mockAlarms.filter((a) => !a.confirmed).length);
        }
      })
      .catch(() => {
        setAlarmCount(mockAlarms.filter((a) => !a.confirmed).length);
      });

    const timer = setTimeout(() => setLoading(false), 800);

    const interval = setInterval(() => {
      setWaterLevel((v) => +(v + (Math.random() - 0.48) * 0.2).toFixed(1));
      setFlowRate((v) => Math.round(v + (Math.random() - 0.45) * 15));
      setRainfall((v) => Math.max(0, +(v + (Math.random() - 0.4) * 2).toFixed(1)));
      setPowerOutput((v) => Math.max(0, Math.round(v + (Math.random() - 0.5) * 5)));
    }, 3000);

    return () => {
      clearTimeout(timer);
      clearInterval(interval);
    };
  }, [setAlarmCount]);

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center">
          <div className="font-orbitron text-cyan text-lg tracking-widest animate-glow-text mb-2">
            系统加载中
          </div>
          <div className="w-48 h-1 bg-cyan/10 rounded mx-auto overflow-hidden">
            <div className="h-full bg-cyan/60 rounded animate-pulse" style={{ width: '60%' }} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col gap-3">
      {/* Header */}
      <div className="flex items-center justify-between px-1">
        <h2 className="font-orbitron text-cyan text-base tracking-wider">
          综合监控大屏
        </h2>
        <div className="flex items-center gap-2 text-xs text-lightblue/50">
          <span>数据刷新: 实时</span>
          <span className="w-2 h-2 rounded-full bg-green animate-pulse" />
        </div>
      </div>

      {/* Main 3-column grid */}
      <div className="flex-1 grid grid-cols-[280px_1fr_280px] gap-3 min-h-0">
        {/* LEFT - Real-time data cards */}
        <div className="flex flex-col gap-3 overflow-y-auto">
          <RealtimeCard
            title="上游水位"
            value={waterLevel}
            unit="m"
            threshold={{ low: 130, high: 144, danger: 146 }}
            trend="up"
            sparkData={waterSpark}
            icon={<Droplets size={16} className="text-cyan/60" />}
          />
          <RealtimeCard
            title="入库流量"
            value={flowRate}
            unit="m³/s"
            threshold={{ low: 200, high: 1200, danger: 1500 }}
            trend="up"
            sparkData={flowSpark}
            icon={<Wind size={16} className="text-cyan/60" />}
          />
          <RealtimeCard
            title="降雨量"
            value={rainfall}
            unit="mm/h"
            threshold={{ low: 0, high: 20, danger: 35 }}
            trend="up"
            sparkData={rainSpark}
            icon={<CloudRain size={16} className="text-cyan/60" />}
          />
          <RealtimeCard
            title="总发电功率"
            value={powerOutput}
            unit="MW"
            threshold={{ low: 0, high: 200, danger: 250 }}
            trend="stable"
            sparkData={powerSpark}
            icon={<Zap size={16} className="text-cyan/60" />}
          />

          {/* Quick summary panel */}
          <div className="panel p-3">
            <div className="text-[10px] text-lightblue/40 uppercase tracking-wider mb-2">关键指标</div>
            <div className="space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="text-lightblue/60">汛限水位</span>
                <span className="font-mono text-orange">145.0 m</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-lightblue/60">当前蓄水量</span>
                <span className="font-mono text-cyan">12.8 亿m³</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-lightblue/60">防洪库容剩余</span>
                <span className="font-mono text-green">3.2 亿m³</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-lightblue/60">下游安全流量</span>
                <span className="font-mono text-cyan">1800 m³/s</span>
              </div>
            </div>
          </div>
        </div>

        {/* CENTER - 3D Scene */}
        <div className="panel panel-glow overflow-hidden">
          <div className="px-3 py-2 border-b border-cyan/10 flex items-center justify-between">
            <span className="text-[11px] text-lightblue/40 font-orbitron tracking-wider">
              3D 枢纽全景
            </span>
            <span className="text-[10px] text-lightblue/30">鼠标拖拽旋转 · 点击设备查看详情</span>
          </div>
          <div className="h-[calc(100%-36px)] min-h-[400px]">
            <Suspense
              fallback={
                <div className="h-full flex items-center justify-center text-lightblue/30 text-sm">
                  加载3D场景...
                </div>
              }
            >
              <ThreeScene waterLevel={waterLevel - 130} />
            </Suspense>
          </div>
        </div>

        {/* RIGHT - Alarm feed */}
        <div className="flex flex-col gap-3">
          <div className="panel p-3">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] text-lightblue/40 uppercase tracking-wider font-orbitron">
                报警信息
              </span>
              <button
                onClick={() => navigate('/alarms')}
                className="text-[10px] text-cyan hover:text-cyan/80"
              >
                查看全部 →
              </button>
            </div>
            <div className="flex gap-2 mb-3">
              <AlarmBadge level="red" count={alarms.filter((a) => a.level === 'red' && !a.confirmed).length} />
              <AlarmBadge level="orange" count={alarms.filter((a) => a.level === 'orange' && !a.confirmed).length} />
              <AlarmBadge level="yellow" count={alarms.filter((a) => a.level === 'yellow').length} />
            </div>
            <div className="space-y-2 max-h-[calc(100vh-320px)] overflow-y-auto">
              {alarms.map((alarm) => (
                <div
                  key={alarm.id}
                  className={`p-2 rounded border transition-colors ${
                    alarm.level === 'red'
                      ? 'bg-red/5 border-red/20'
                      : alarm.level === 'orange'
                      ? 'bg-orange/5 border-orange/20'
                      : 'bg-yellow-500/5 border-yellow-500/20'
                  } ${!alarm.confirmed ? (alarm.level === 'red' ? 'animate-alarm-pulse' : '') : 'opacity-50'}`}
                >
                  <div className="flex items-start justify-between">
                    <AlarmBadge level={alarm.level} size="sm" pulse={!alarm.confirmed && alarm.level === 'red'} />
                    <span className="text-[10px] font-mono text-lightblue/30">{alarm.time}</span>
                  </div>
                  <p className="text-[11px] text-lightblue/70 mt-1 leading-tight">{alarm.message}</p>
                  <div className="flex items-center justify-between mt-1">
                    <span className="text-[10px] text-lightblue/30">{alarm.source}</span>
                    {!alarm.confirmed && (
                      <button className="text-[10px] text-cyan hover:underline">确认</button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom strip - Gate & Generator status */}
      <div className="panel p-2">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <DoorOpen size={14} className="text-cyan/60" />
            <span className="text-[10px] text-lightblue/40 font-orbitron">闸门状态</span>
          </div>
          <div className="flex items-center gap-1.5 flex-1">
            {mockGates.map((gate) => (
              <button
                key={gate.id}
                onClick={() => navigate('/basic-info/equipment')}
                className={`flex items-center gap-1 px-2 py-1 rounded text-[10px] border transition-colors ${
                  gate.status === 'fault'
                    ? 'bg-red/10 border-red/30 text-red'
                    : gate.status === 'maintenance'
                    ? 'bg-yellow-500/10 border-yellow-500/30 text-yellow-500'
                    : gate.opening > 0
                    ? 'bg-green/10 border-green/30 text-green'
                    : 'bg-lightblue/5 border-lightblue/15 text-lightblue/40'
                }`}
              >
                <span className="font-mono">{gate.opening}%</span>
                <span>{gate.name}</span>
              </button>
            ))}
          </div>

          <div className="w-px h-6 bg-cyan/10" />

          <div className="flex items-center gap-2">
            <Factory size={14} className="text-cyan/60" />
            <span className="text-[10px] text-lightblue/40 font-orbitron">机组状态</span>
          </div>
          <div className="flex items-center gap-1.5">
            {mockGens.map((gen) => (
              <button
                key={gen.id}
                onClick={() => navigate('/basic-info/equipment')}
                className="flex items-center gap-1.5"
              >
                <StatusBadge status={gen.status} size="sm" />
                <div className="flex flex-col">
                  <span className="text-[10px] text-lightblue/50">{gen.name}</span>
                  <span className="font-mono text-[10px] text-cyan">{gen.output}/{gen.maxOutput}MW</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
