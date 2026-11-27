import React, { useState } from 'react';
import {
  History,
  Calendar,
  Download,
  Power,
  User,
  Cpu,
  Clock,
  AlertTriangle,
  Check,
  Flame,
  Trash2,
  Layers,
} from 'lucide-react';
import { useTank } from '../context/TankContext';

export const HistoryScreen: React.FC = () => {
  const { auditEvents, history, clearAllHistory, config } = useTank();
  const [sourceFilter, setSourceFilter] = useState<'esp32-hc-sr04' | 'legacy' | 'all'>('esp32-hc-sr04');
  const [showChart, setShowChart] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const realEventsCount = auditEvents.filter((a) => a.fuente === 'esp32-hc-sr04').length;
  const legacyEventsCount = auditEvents.filter((a) => a.fuente !== 'esp32-hc-sr04').length;

  const filteredEvents = auditEvents.filter((item) => {
    if (sourceFilter === 'esp32-hc-sr04') return item.fuente === 'esp32-hc-sr04';
    if (sourceFilter === 'legacy') return item.fuente !== 'esp32-hc-sr04';
    return true;
  });

  const handleExportCsv = () => {
    const csvHeader = 'ID,Fuente,Usuario,Acción,Modo,Fecha,Hora,Estado Bomba,Distancia(cm),Nivel,Motivo\n';
    const rows = filteredEvents
      .map(
        (h) =>
          `"${h.id || ''}","${h.fuente || 'legacy'}","${h.usuario || ''}","${h.accion || ''}","${h.modo}","${h.fecha}","${h.hora}","${h.estado}","${h.distanciaCm ?? ''}","${h.nivel || ''}","${h.motivo || ''}"`
      )
      .join('\n');
    const blob = new Blob([csvHeader + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `historial_estanque_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setDownloadSuccess(true);
    setTimeout(() => setDownloadSuccess(false), 2500);
  };

  // Gráfica únicamente sobre mediciones reales con porcentaje calibrado
  const chartPoints = history
    .filter((p) => p.source === 'esp32-hc-sr04' && typeof p.levelPercent === 'number')
    .slice(0, 12)
    .reverse();

  const maxVal = 100;
  const svgWidth = 320;
  const svgHeight = 80;
  const paddingX = 15;
  const paddingY = 10;

  const pointsString =
    chartPoints.length >= 2
      ? chartPoints
          .map((p, idx) => {
            const x = paddingX + (idx / Math.max(1, chartPoints.length - 1)) * (svgWidth - 2 * paddingX);
            const y =
              svgHeight -
              paddingY -
              ((p.levelPercent as number) / maxVal) * (svgHeight - 2 * paddingY);
            return `${x},${y}`;
          })
          .join(' ')
      : '';

  return (
    <div className="flex-1 flex flex-col p-4 space-y-4 overflow-y-auto">
      <div className="flex items-start justify-between pt-1">
        <div>
          <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
            Historial y Auditoría IoT
          </h1>
          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            <span>Mediciones reales separadas de históricos previos</span>
            <span>•</span>
            <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400 font-mono text-[10px]">
              <Flame className="w-3 h-3 fill-current" />
              <span>Firebase historial/</span>
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setShowChart(!showChart)}
            className={`p-1.5 rounded-xl border text-xs cursor-pointer transition-colors ${
              showChart
                ? 'bg-sky-100 text-sky-700 border-sky-300 dark:bg-sky-950 dark:text-sky-300 dark:border-sky-800'
                : 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
            }`}
            title="Alternar gráfico de tendencia real"
          >
            <Layers className="w-4 h-4" />
          </button>

          <button
            onClick={handleExportCsv}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-medium shadow-xs transition-colors cursor-pointer"
            title="Descargar reporte CSV"
          >
            {downloadSuccess ? <Check className="w-3.5 h-3.5" /> : <Download className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{downloadSuccess ? 'Exportado' : 'Exportar'}</span>
          </button>
        </div>
      </div>

      {/* Mini Trend Graph (Solo datos reales HC-SR04) */}
      {showChart && (
        <div
          className={`p-4 rounded-3xl border animate-in fade-in duration-200 ${
            config.darkMode ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200/90 shadow-sm'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Tendencia Real HC-SR04 (%)
            </span>
            <span className="text-[11px] text-rose-500 font-mono font-medium">
              Crítico: {config.minAllowedLevelPercent}%
            </span>
          </div>

          {pointsString ? (
            <div className="relative w-full h-20 overflow-hidden">
              <svg className="w-full h-full overflow-visible" viewBox={`0 0 ${svgWidth} ${svgHeight}`}>
                <line
                  x1="0"
                  y1={svgHeight - paddingY - (config.minAllowedLevelPercent / maxVal) * (svgHeight - 2 * paddingY)}
                  x2={svgWidth}
                  y2={svgHeight - paddingY - (config.minAllowedLevelPercent / maxVal) * (svgHeight - 2 * paddingY)}
                  stroke="#ef4444"
                  strokeDasharray="4 4"
                  strokeWidth="1.5"
                />
                <polygon
                  points={`0,${svgHeight} ${pointsString} ${svgWidth},${svgHeight}`}
                  fill="url(#historyGrad)"
                  opacity="0.25"
                />
                <polyline
                  points={pointsString}
                  fill="none"
                  stroke="#0284c7"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <defs>
                  <linearGradient id="historyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#0284c7" />
                    <stop offset="100%" stopColor="#0284c7" stopOpacity="0" />
                  </linearGradient>
                </defs>
              </svg>
            </div>
          ) : (
            <div className="text-xs text-slate-400 text-center py-4">
              Aún no hay suficientes mediciones reales calibradas del HC-SR04 para trazar la tendencia.
            </div>
          )}
        </div>
      )}

      {/* Source Separation Chips */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs scrollbar-none">
        {[
          { id: 'esp32-hc-sr04', label: `Mediciones Reales HC-SR04 (${realEventsCount})` },
          { id: 'legacy', label: `Históricos Previos (${legacyEventsCount})` },
          { id: 'all', label: `Todos (${auditEvents.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setSourceFilter(tab.id as 'esp32-hc-sr04' | 'legacy' | 'all')}
            className={`px-3 py-1.5 rounded-full font-medium transition-all whitespace-nowrap cursor-pointer ${
              sourceFilter === tab.id
                ? 'bg-sky-600 text-white shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Count & Clear */}
      <div className="flex items-center justify-between text-xs text-slate-400 px-1">
        <span>Mostrando {filteredEvents.length} registros</span>
        {auditEvents.length > 0 && (
          <div>
            {confirmClear ? (
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-rose-500">¿Limpiar todo Firebase?</span>
                <button
                  onClick={async () => {
                    await clearAllHistory();
                    setConfirmClear(false);
                  }}
                  className="px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-bold cursor-pointer"
                >
                  Sí
                </button>
                <button
                  onClick={() => setConfirmClear(false)}
                  className="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 text-[10px] cursor-pointer"
                >
                  No
                </button>
              </div>
            ) : (
              <button
                onClick={() => setConfirmClear(true)}
                className="text-slate-400 hover:text-rose-500 cursor-pointer flex items-center gap-1 text-[11px]"
              >
                <Trash2 className="w-3 h-3" />
                <span>Limpiar</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Audit Events List */}
      <div className="space-y-3 flex-1">
        {filteredEvents.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-8 text-center text-slate-400 my-auto">
            <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-900 flex items-center justify-center mb-3">
              <History className="w-8 h-8 text-slate-400" />
            </div>
            <div className="font-bold text-sm text-slate-700 dark:text-slate-300">
              {sourceFilter === 'esp32-hc-sr04'
                ? 'Sin mediciones reales HC-SR04 registradas'
                : 'No hay eventos en esta categoría'}
            </div>
            <p className="text-xs text-slate-500 max-w-xs mt-1">
              Los eventos reales del ESP32 + HC-SR04 (calibraciones, fallos de sensor y cambios de umbral) aparecerán aquí automáticamente.
            </p>
          </div>
        ) : (
          filteredEvents.map((evt, index) => {
            const isManual = evt.modo === 'manual';
            const isPumpOn = evt.estado === 'ON';
            const isRealSource = evt.fuente === 'esp32-hc-sr04';

            return (
              <div
                key={evt.id || index}
                className={`p-4 rounded-3xl border transition-all ${
                  config.darkMode
                    ? 'bg-slate-900/90 border-slate-800'
                    : 'bg-white border-slate-200/90 shadow-2xs hover:shadow-xs'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`w-9 h-9 rounded-2xl flex items-center justify-center shadow-xs ${
                        isRealSource
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {isManual ? <User className="w-4 h-4" /> : <Cpu className="w-4 h-4" />}
                    </div>

                    <div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                        <span>{evt.usuario}</span>
                      </div>
                      <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 mt-0.5">
                        {evt.accion}
                      </div>
                    </div>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider ${
                      isRealSource
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 border border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    <span>{isRealSource ? 'HC-SR04 Real' : 'Histórico Previo'}</span>
                  </span>
                </div>

                {(evt.motivo || evt.nivel || typeof evt.distanciaCm === 'number') && (
                  <div className="mt-2.5 p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200/70 dark:border-slate-800 text-[11px] space-y-1">
                    {evt.motivo && (
                      <div className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400 font-medium">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        <span>{evt.motivo}</span>
                      </div>
                    )}
                    <div className="flex flex-wrap gap-3 text-slate-500 dark:text-slate-400 font-mono">
                      {evt.nivel && (
                        <span>
                          Nivel: <strong className="text-slate-800 dark:text-slate-200">{evt.nivel}</strong>
                        </span>
                      )}
                      {typeof evt.distanciaCm === 'number' && (
                        <span>
                          Distancia: <strong className="text-slate-800 dark:text-slate-200">{evt.distanciaCm} cm</strong>
                        </span>
                      )}
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-400">
                  <div className="flex items-center gap-2">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{evt.fecha}</span>
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1 font-mono">
                      <Clock className="w-3.5 h-3.5" />
                      <span>{evt.hora}</span>
                    </span>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                      isPumpOn
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                    }`}
                  >
                    <Power className="w-2.5 h-2.5" />
                    <span>{isPumpOn ? 'Bomba ON' : 'Bomba OFF'}</span>
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
