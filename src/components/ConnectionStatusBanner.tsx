import React from 'react';
import {
  Wifi,
  WifiOff,
  Cpu,
  Smartphone,
  RotateCw,
  AlertOctagon,
  AlertTriangle,
  Flame,
} from 'lucide-react';
import { useTank } from '../context/TankContext';

export const ConnectionStatusBanner: React.FC = () => {
  const {
    telemetry,
    config,
    reconnectDevice,
    setCurrentScreen,
  } = useTank();

  const isEsp32Connected = telemetry.esp32Status === 'connected';
  const isConnecting = telemetry.esp32Status === 'connecting';
  const isSensorOk = isEsp32Connected && telemetry.sensorStatus === 'ok';
  const isUncalibrated = isEsp32Connected && telemetry.sensorStatus === 'uncalibrated';
  const isSensorFault =
    isEsp32Connected &&
    (telemetry.sensorStatus === 'no_response' || telemetry.sensorStatus === 'invalid');

  const getMainTitle = () => {
    if (isConnecting) return `Conectando con ESP32 (${telemetry.reconnectAttempts})...`;
    if (telemetry.esp32Status === 'timeout') return 'ESP32 SIN RESPUESTA (TIMEOUT)';
    if (telemetry.esp32Status === 'unauthorized') return 'ESP32 RECHAZÓ TOKEN (HTTP 401)';
    if (!isEsp32Connected) return 'ESP32 DESCONECTADO';
    if (isSensorFault) return 'SENSOR SIN RESPUESTA';
    if (isUncalibrated) return 'SENSOR SIN CALIBRAR';
    if (telemetry.readingStale) return 'LECTURA DESACTUALIZADA';
    return 'ESP32 Y HC-SR04 CONECTADOS';
  };

  const getBannerTheme = () => {
    if (isConnecting || isUncalibrated || telemetry.readingStale) {
      return 'bg-amber-50/80 dark:bg-amber-950/40 border-amber-200 dark:border-amber-900 text-amber-800 dark:text-amber-200';
    }
    if (!isEsp32Connected || isSensorFault) {
      return 'bg-rose-50/80 dark:bg-rose-950/50 border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-200';
    }
    return 'bg-emerald-50/70 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-200';
  };

  const ageLabel =
    telemetry.readingAgeMs !== null
      ? `${Math.max(0, Math.round(telemetry.readingAgeMs / 1000))}s`
      : '—';

  return (
    <div className="space-y-2">
      {/* Node Roles Bar: Sensor Node vs Monitoring Station */}
      <div className="flex items-center justify-between px-3 py-1.5 rounded-2xl bg-slate-100/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 text-[11px]">
        <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
          <div className="p-1 rounded-lg bg-sky-100 dark:bg-sky-950 text-sky-600 dark:text-sky-400">
            <Cpu className="w-3.5 h-3.5" />
          </div>
          <div>
            <div className="font-bold flex items-center gap-1">
              <span>ESP32 + HC-SR04</span>
            </div>
            <div className="text-[10px] text-slate-400 font-mono truncate max-w-[140px]">
              {config.esp32Ip ? `${config.esp32Ip}:${config.esp32Port}` : 'IP sin configurar'}
            </div>
          </div>
        </div>

        <div className="flex flex-col items-center px-1">
          <div className="flex items-center gap-1 text-[10px] font-mono text-slate-400">
            {isEsp32Connected ? (
              <Wifi className="w-3 h-3 text-emerald-500" />
            ) : (
              <WifiOff className="w-3 h-3 text-rose-500" />
            )}
            <span className="hidden sm:inline">HTTP 2.4G</span>
          </div>
          <span className="text-[9px] text-slate-400 font-mono">
            {isEsp32Connected && telemetry.latencyMs !== null ? `${telemetry.latencyMs}ms` : 'Sin enlace'}
          </span>
        </div>

        <div className="flex items-center gap-1.5 text-right text-slate-700 dark:text-slate-300">
          <div>
            <div className="font-bold flex items-center justify-end gap-1">
              <span>WaterTankMonitor</span>
            </div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
              {telemetry.firebaseConnected ? 'Firebase en línea' : 'Firebase local'}
            </div>
          </div>
          <div className="p-1 rounded-lg bg-sky-100 dark:bg-sky-950 text-sky-600 dark:text-sky-400">
            <Smartphone className="w-3.5 h-3.5" />
          </div>
        </div>
      </div>

      {/* Real Connection & Hardware Status Banner */}
      <div className={`px-3 py-2 rounded-2xl border transition-all flex items-center justify-between gap-2 text-xs ${getBannerTheme()}`}>
        <div className="flex items-center gap-2 min-w-0">
          {isSensorOk && !telemetry.readingStale ? (
            <span className="relative flex h-2.5 w-2.5 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
            </span>
          ) : isConnecting ? (
            <RotateCw className="w-3.5 h-3.5 text-amber-600 animate-spin shrink-0" />
          ) : isUncalibrated || telemetry.readingStale ? (
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
          ) : (
            <AlertOctagon className="w-3.5 h-3.5 text-rose-600 shrink-0" />
          )}

          <div className="leading-tight min-w-0">
            <div className="font-bold text-[11px] flex items-center gap-1.5 flex-wrap">
              <span>{getMainTitle()}</span>
              {isEsp32Connected && telemetry.wifiRssi !== null && (
                <span className="text-[10px] font-mono px-1.5 rounded-md bg-white/60 dark:bg-slate-900/60">
                  Wi-Fi {telemetry.wifiRssi} dBm
                </span>
              )}
            </div>
            <div className="text-[10px] opacity-85 mt-0.5 flex items-center gap-1.5 flex-wrap">
              {isEsp32Connected ? (
                <>
                  <span>Antigüedad lectura: {ageLabel}</span>
                  <span>•</span>
                  <span className="flex items-center gap-1 font-mono font-semibold">
                    <Flame className="w-2.5 h-2.5" />
                    <span>{telemetry.firebaseConnected ? 'RTDB Activo' : 'RTDB Offline'}</span>
                  </span>
                </>
              ) : (
                <span className="truncate">
                  {telemetry.connectionErrorDetail || 'Sin comunicación HTTP con el ESP32'}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {isUncalibrated ? (
            <button
              onClick={() => setCurrentScreen('settings')}
              className="px-2.5 py-1 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-[11px] cursor-pointer"
            >
              Calibrar
            </button>
          ) : !config.esp32Ip ? (
            <button
              onClick={() => setCurrentScreen('settings')}
              className="px-2.5 py-1 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-[11px] cursor-pointer"
            >
              Configurar IP
            </button>
          ) : (
            <button
              onClick={() => void reconnectDevice()}
              className="px-2.5 py-1 rounded-xl bg-white/80 dark:bg-slate-800 hover:bg-white text-[10px] font-semibold border border-current cursor-pointer flex items-center gap-1"
            >
              <RotateCw className={`w-3 h-3 ${isConnecting ? 'animate-spin' : ''}`} />
              <span>Reintentar</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
