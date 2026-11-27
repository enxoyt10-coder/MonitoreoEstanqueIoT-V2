import React from 'react';

interface WaterWaveProps {
  levelPercent: number | null; // 0 to 100 or null when SIN DATOS / SIN CALIBRAR
  isCritical?: boolean;
  isMedium?: boolean;
  isPumpOn?: boolean;
  emptyLabel?: string;
  className?: string;
}

export const WaterWave: React.FC<WaterWaveProps> = ({
  levelPercent,
  isCritical = false,
  isMedium = false,
  isPumpOn = false,
  emptyLabel = 'SIN DATOS',
  className = '',
}) => {
  const hasLevel = typeof levelPercent === 'number' && Number.isFinite(levelPercent);
  const clampedPercent = hasLevel ? Math.max(0, Math.min(100, levelPercent as number)) : 0;

  const getGradientColors = () => {
    if (isCritical) {
      return {
        top: '#ef4444',
        bottom: '#991b1b',
        wave1: 'rgba(239, 68, 68, 0.45)',
        wave2: 'rgba(220, 38, 38, 0.75)',
      };
    }
    if (isMedium) {
      return {
        top: '#f59e0b',
        bottom: '#b45309',
        wave1: 'rgba(245, 158, 11, 0.45)',
        wave2: 'rgba(217, 119, 6, 0.75)',
      };
    }
    return {
      top: '#38bdf8',
      bottom: '#0284c7',
      wave1: 'rgba(56, 189, 248, 0.5)',
      wave2: 'rgba(2, 132, 199, 0.85)',
    };
  };

  const colors = getGradientColors();

  return (
    <div className={`relative overflow-hidden ${className}`}>
      {/* Background grid markings for depth */}
      <div className="absolute inset-0 pointer-events-none z-10 flex flex-col justify-between px-3 py-2 opacity-30 text-[10px] font-mono">
        <div className="border-b border-dashed border-current flex justify-between">
          <span>100%</span>
          <span>Max</span>
        </div>
        <div className="border-b border-dashed border-current flex justify-between">
          <span>75%</span>
          <span></span>
        </div>
        <div className="border-b border-dashed border-current flex justify-between">
          <span>50%</span>
          <span>Med</span>
        </div>
        <div className="border-b border-dashed border-current flex justify-between">
          <span>25%</span>
          <span></span>
        </div>
        <div className="border-b border-dashed border-current flex justify-between text-red-500 font-bold">
          <span>0%</span>
          <span>Min</span>
        </div>
      </div>

      {!hasLevel ? (
        <div className="absolute inset-0 flex items-center justify-center z-20 px-2 text-center bg-slate-200/40 dark:bg-slate-900/70">
          <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-1 rounded-lg bg-slate-900/80 text-slate-200 border border-slate-700">
            {emptyLabel}
          </span>
        </div>
      ) : (
        <div
          className="absolute bottom-0 left-0 right-0 transition-all duration-700 ease-out"
          style={{ height: `${clampedPercent}%` }}
        >
          <div className="absolute -top-5 left-0 right-0 h-6 overflow-hidden pointer-events-none">
            <svg
              className={`w-[200%] h-full text-current transition-transform duration-1000 ${
                isPumpOn ? 'animate-wave-fast' : 'animate-wave-slow'
              }`}
              viewBox="0 0 1200 120"
              preserveAspectRatio="none"
            >
              <path
                d="M0,0 C150,90 350,-40 500,50 C650,140 900,-20 1200,40 L1200,120 L0,120 Z"
                fill={colors.wave1}
              />
            </svg>
            <svg
              className={`absolute top-1 w-[200%] h-full -left-20 text-current transition-transform duration-700 ${
                isPumpOn ? 'animate-wave-medium' : 'animate-wave-gentle'
              }`}
              viewBox="0 0 1200 120"
              preserveAspectRatio="none"
            >
              <path
                d="M0,30 C200,100 450,10 600,60 C750,110 950,20 1200,50 L1200,120 L0,120 Z"
                fill={colors.wave2}
              />
            </svg>
          </div>

          <div
            className="w-full h-full relative"
            style={{
              background: `linear-gradient(180deg, ${colors.top} 0%, ${colors.bottom} 100%)`,
            }}
          >
            {isPumpOn && (
              <div className="absolute inset-0 pointer-events-none overflow-hidden">
                <span className="absolute bottom-2 left-1/4 w-2 h-2 rounded-full bg-white/40 animate-ping" />
                <span className="absolute bottom-6 left-1/2 w-3 h-3 rounded-full bg-white/30 animate-pulse delay-100" />
                <span className="absolute bottom-4 right-1/4 w-2.5 h-2.5 rounded-full bg-white/50 animate-bounce delay-300" />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
