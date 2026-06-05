interface AlarmBadgeProps {
  level: 'red' | 'orange' | 'yellow';
  count?: number;
  pulse?: boolean;
  size?: 'sm' | 'md';
}

const levelConfig = {
  red: { bg: 'bg-red/20', border: 'border-red/40', text: 'text-red', label: '紧急' },
  orange: { bg: 'bg-orange/20', border: 'border-orange/40', text: 'text-orange', label: '重要' },
  yellow: { bg: 'bg-yellow-500/20', border: 'border-yellow-500/40', text: 'text-yellow-500', label: '一般' },
};

export default function AlarmBadge({ level, count, pulse = true, size = 'sm' }: AlarmBadgeProps) {
  const config = levelConfig[level];
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border ${config.bg} ${config.border} ${
        size === 'sm' ? 'px-2 py-0.5 text-[10px]' : 'px-3 py-1 text-xs'
      } ${pulse && level === 'red' ? 'animate-alarm-pulse' : ''}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${config.text.replace('text-', 'bg-')}`} />
      <span className={config.text}>{config.label}</span>
      {count !== undefined && (
        <span className={`font-mono ${config.text}`}>{count}</span>
      )}
    </span>
  );
}
