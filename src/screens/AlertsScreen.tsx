import React, { useState } from 'react';
import {
  AlertTriangle,
  ShieldAlert,
  Radio,
  WifiOff,
  CheckCircle2,
  Trash2,
  Check,
  Info,
  Clock,
  Calendar,
  Flame,
  AlertCircle,
} from 'lucide-react';
import { useTank } from '../context/TankContext';
import { AlertItem } from '../types';

export const AlertsScreen: React.FC = () => {
  const {
    alerts,
    dismissAlert,
    markAlertRead,
    clearAllAlerts,
    config,
  } = useTank();

  const [activeFilter, setActiveFilter] = useState<'all' | 'alta' | 'media' | 'baja'>('all');
  const [confirmClear, setConfirmClear] = useState(false);

  const filteredAlerts = alerts.filter((item) => {
    if (activeFilter === 'all') return true;
    const prio =
      item.prioridad ||
      (item.type === 'critical' ? 'alta' : item.type === 'warning' ? 'media' : 'baja');
    return prio === activeFilter;
  });

  const getAlertIcon = (title: string, code?: AlertItem['code']) => {
    const lower = title.toLowerCase();
    if (lower.includes('bomba') || code === 'DRY_RUN_PREVENTED' || code === 'PUMP_LOCKED') {
      return <ShieldAlert className="w-5 h-5 text-rose-600 dark:text-rose-400" />;
    }
    if (lower.includes('crítico') || lower.includes('critico') || code === 'LEVEL_CRITICAL') {
      return <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400" />;
    }
    if (lower.includes('sensor') || lower.includes('calibr') || code === 'SENSOR_DISCONNECTED' || code === 'UNCALIBRATED') {
      return <Radio className="w-5 h-5 text-amber-600 dark:text-amber-400" />;
    }
    if (lower.includes('wi-fi') || lower.includes('desconect') || code === 'WIFI_LOST') {
      return <WifiOff className="w-5 h-5 text-rose-600 dark:text-rose-400" />;
    }
    if (lower.includes('error')) {
      return <AlertCircle className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />;
    }
    return <Info className="w-5 h-5 text-sky-600 dark:text-sky-400" />;
  };

  const getPriorityStyle = (prioridad?: 'alta' | 'media' | 'baja', type?: AlertItem['type']) => {
    const p = prioridad || (type === 'critical' ? 'alta' : type === 'warning' ? 'media' : 'baja');
    switch (p) {
      case 'alta':
        return {
          bg: config.darkMode ? 'bg-rose-950/30' : 'bg-rose-50/70',
          border: 'border-rose-200 dark:border-rose-900',
          badge:
            'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300 border border-rose-300 dark:border-rose-800',
          label: 'Prioridad Alta',
        };
      case 'media':
        return {
          bg: config.darkMode ? 'bg-amber-950/30' : 'bg-amber-50/70',
          border: 'border-amber-200 dark:border-amber-900',
          badge:
            'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300 border border-amber-300 dark:border-amber-800',
          label: 'Prioridad Media',
        };
      default:
        return {
          bg: config.darkMode ? 'bg-slate-900/90' : 'bg-white',
          border: 'border-slate-200 dark:border-slate-800',
          badge:
            'bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300 border border-sky-300 dark:border-sky-800',
          label: 'Prioridad Baja',
        };
    }
  };

  return (
    <div className="flex-1 flex flex-col p-4 space-y-4 overflow-y-auto">
      <div className="flex items-start justify-between pt-1">
        <div>
          <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
            Alertas Reales del Sistema
          </h1>
          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            <span>Eventos del sensor HC-SR04 y conexión</span>
            <span>•</span>
            <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400 font-mono text-[10px]">
              <Flame className="w-3 h-3 fill-current" />
              <span>Firebase alertas/</span>
            </span>
          </div>
        </div>

        {alerts.length > 0 && (
          confirmClear ? (
            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
              <span className="text-[10px] text-rose-500 font-bold px-1">¿Borrar?</span>
              <button
                onClick={async () => {
                  await clearAllAlerts();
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
              className="p-1.5 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
              title="Limpiar todas las alertas"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )
        )}
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs scrollbar-none">
        {[
          { id: 'all', label: `Todas (${alerts.length})` },
          {
            id: 'alta',
            label: `Prioridad Alta (${alerts.filter((a) => a.prioridad === 'alta' || (!a.prioridad && a.type === 'critical')).length})`,
          },
          {
            id: 'media',
            label: `Media (${alerts.filter((a) => a.prioridad === 'media' || (!a.prioridad && a.type === 'warning')).length})`,
          },
          {
            id: 'baja',
            label: `Baja (${alerts.filter((a) => a.prioridad === 'baja' || (!a.prioridad && a.type === 'info')).length})`,
          },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveFilter(tab.id as 'all' | 'alta' | 'media' | 'baja')}
            className={`px-3 py-1.5 rounded-full font-medium transition-all whitespace-nowrap cursor-pointer ${
              activeFilter === tab.id
                ? 'bg-sky-600 text-white shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Alerts List */}
      <div className="space-y-3 flex-1">
        {filteredAlerts.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-8 text-center text-slate-400 my-auto">
            <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-900 flex items-center justify-center mb-3">
              <CheckCircle2 className="w-8 h-8 text-emerald-500" />
            </div>
            <div className="font-bold text-sm text-slate-700 dark:text-slate-300">
              No hay alertas registradas
            </div>
            <p className="text-xs text-slate-500 max-w-xs mt-1">
              Las alertas se generarán automáticamente únicamente cuando el ESP32 o el sensor HC-SR04 detecten un evento real.
            </p>
          </div>
        ) : (
          filteredAlerts.map((alert) => {
            const styles = getPriorityStyle(alert.prioridad, alert.type);

            return (
              <div
                key={alert.id}
                className={`p-4 rounded-3xl border transition-all ${styles.bg} ${styles.border} ${
                  !alert.read ? 'ring-1 ring-sky-500/30' : 'opacity-90'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="p-2.5 rounded-2xl bg-white dark:bg-slate-900 shadow-xs shrink-0">
                    {getAlertIcon(alert.title, alert.code)}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {alert.title}
                        </h4>
                        {!alert.read && <span className="w-2 h-2 rounded-full bg-sky-500 shrink-0" />}
                      </div>

                      <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full shrink-0 ${styles.badge}`}>
                        {styles.label}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                      {alert.description}
                    </p>

                    <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-200/60 dark:border-slate-800/60 text-[11px] text-slate-400">
                      <div className="flex items-center gap-2">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" />
                          <span>{alert.dateFormatted}</span>
                        </span>
                        <span>•</span>
                        <span className="flex items-center gap-1 font-mono">
                          <Clock className="w-3.5 h-3.5" />
                          <span>{alert.timeFormatted}</span>
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        {!alert.read && (
                          <button
                            onClick={() => markAlertRead(alert.id)}
                            className="text-sky-600 dark:text-sky-400 hover:underline cursor-pointer flex items-center gap-1"
                          >
                            <Check className="w-3 h-3" />
                            <span>Marcar leída</span>
                          </button>
                        )}
                        <button
                          onClick={() => dismissAlert(alert.id)}
                          className="text-slate-400 hover:text-rose-500 cursor-pointer p-1"
                          title="Eliminar alerta de Firebase"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
