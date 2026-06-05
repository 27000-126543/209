interface StatusBadgeProps {
  status: 'running' | 'stopped' | 'maintenance' | 'fault';
  label?: string;
  size?: 'sm' | 'md';
}

const statusConfig = {
  running: { bg: 'bg-green/15', border: 'border-green/30', dot: 'bg-green', text: 'text-green', label: '运行中' },
  stopped: { bg: 'bg-lightblue/10', border: 'border-lightblue/20', dot: 'bg-lightblue/40', text: 'text-lightblue/60', label: '停机' },
  maintenance: { bg: 'bg-yellow-500/15', border: 'border-yellow-500/30', dot: 'bg-yellow-500', text: 'text-yellow-500', label: '检修' },
  fault: { bg: 'bg-red/15', border: 'border-red/30', dot: 'bg-red', text: 'text-red', label: '故障' },
};

export default function StatusBadge({ status, label, size = 'sm' }: StatusBadgeProps) {
  const config = statusConfig[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border ${config.bg} ${config.border} ${
        size === 'sm' ? 'px-2 py-0.5 text-[10px]' : 'px-3 py-1 text-xs'
      } ${status === 'fault' ? 'animate-alarm-pulse' : ''}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${config.dot} ${status === 'running' ? 'animate-pulse' : ''}`} />
      <span className={config.text}>{label || config.label}</span>
    </span>
  );
}
