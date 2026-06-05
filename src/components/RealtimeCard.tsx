import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface RealtimeCardProps {
  title: string;
  value: number;
  unit: string;
  threshold?: { low: number; high: number; danger: number };
  trend?: 'up' | 'down' | 'stable';
  sparkData?: number[];
  icon?: React.ReactNode;
}

export default function RealtimeCard({
  title,
  value,
  unit,
  threshold,
  trend = 'stable',
  sparkData = [],
  icon,
}: RealtimeCardProps) {
  const getThresholdColor = () => {
    if (!threshold) return 'cyan';
    if (value >= threshold.danger) return 'red';
    if (value >= threshold.high) return 'orange';
    if (value <= threshold.low) return 'orange';
    return 'green';
  };

  const getThresholdPercent = () => {
    if (!threshold) return 50;
    const range = threshold.danger - threshold.low;
    return Math.min(100, Math.max(0, ((value - threshold.low) / range) * 100));
  };

  const color = getThresholdColor();
  const percent = getThresholdPercent();
  const colorMap: Record<string, string> = {
    cyan: 'text-cyan',
    green: 'text-green',
    orange: 'text-orange',
    red: 'text-red',
  };
  const bgColorMap: Record<string, string> = {
    cyan: 'bg-cyan',
    green: 'bg-green',
    orange: 'bg-orange',
    red: 'bg-red',
  };

  const maxSpark = Math.max(...sparkData, 1);
  const minSpark = Math.min(...sparkData, 0);

  return (
    <div className="panel panel-glow p-3 animate-fade-in-up">
      <div className="flex items-center justify-between mb-2">
        <span className="text-[11px] text-lightblue/50 uppercase tracking-wide">{title}</span>
        {trend === 'up' && <TrendingUp size={12} className="text-orange" />}
        {trend === 'down' && <TrendingDown size={12} className="text-cyan" />}
        {trend === 'stable' && <Minus size={12} className="text-lightblue/30" />}
      </div>
      <div className="flex items-end gap-1.5 mb-2">
        {icon}
        <span className={`font-mono text-2xl font-bold glow-value ${colorMap[color]}`}>
          {value.toFixed(threshold ? 1 : 0)}
        </span>
        <span className="text-[10px] text-lightblue/40 mb-1">{unit}</span>
      </div>
      {sparkData.length > 0 && (
        <div className="h-8 mb-2">
          <svg viewBox={`0 0 ${sparkData.length * 6} 24`} className="w-full h-full" preserveAspectRatio="none">
            <polyline
              fill="none"
              stroke={color === 'cyan' ? '#00D4FF' : color === 'green' ? '#00E676' : color === 'orange' ? '#FF6B35' : '#FF2D55'}
              strokeWidth="1.5"
              strokeLinejoin="round"
              points={sparkData
                .map((v, i) => {
                  const x = i * 6;
                  const y = 22 - ((v - minSpark) / (maxSpark - minSpark || 1)) * 20;
                  return `${x},${y}`;
                })
                .join(' ')}
            />
            <linearGradient id={`grad-${title}`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor={color === 'cyan' ? '#00D4FF' : color === 'green' ? '#00E676' : color === 'orange' ? '#FF6B35' : '#FF2D55'} stopOpacity="0.3" />
              <stop offset="100%" stopColor={color === 'cyan' ? '#00D4FF' : color === 'green' ? '#00E676' : color === 'orange' ? '#FF6B35' : '#FF2D55'} stopOpacity="0" />
            </linearGradient>
            <polygon
              fill={`url(#grad-${title})`}
              points={`0,22 ${sparkData
                .map((v, i) => {
                  const x = i * 6;
                  const y = 22 - ((v - minSpark) / (maxSpark - minSpark || 1)) * 20;
                  return `${x},${y}`;
                })
                .join(' ')} ${(sparkData.length - 1) * 6},22`}
            />
          </svg>
        </div>
      )}
      {threshold && (
        <div className="threshold-bar">
          <div
            className={`threshold-bar-fill ${bgColorMap[color]}`}
            style={{ width: `${percent}%` }}
          />
        </div>
      )}
    </div>
  );
}
