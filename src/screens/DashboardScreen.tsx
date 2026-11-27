import React, { useState } from 'react';
import {
  RotateCw,
  Power,
  Ruler,
  Clock,
  Droplet,
  AlertTriangle,
  AlertOctagon,
  ChevronRight,
  Flame,
  Lightbulb,
  User,
} from 'lucide-react';
import { useTank } from '../context/TankContext';
import { WaterWave } from '../components/WaterWave';
import { ConnectionStatusBanner } from '../components/ConnectionStatusBanner';

export const DashboardScreen: React.FC = () => {
  const {
    telemetry,
    config,
    refreshTelemetry,
    setCurrentScreen,
    permissions,
  } = useTank();

  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await refreshTelemetry();
    } finally {
      setIsRefreshing(false);
    }
  };

  const isEsp32Connected = telemetry.esp32Status === 'connected';
  const isSensorFault =
    isEsp32Connected &&
    (telemetry.sensorStatus === 'no_response' || telemetry.sensorStatus === 'invalid');
  const isUncalibrated = isEsp32Connected && telemetry.sensorStatus === 'uncalibrated';
  const hasCalibratedReading =
    isEsp32Connected &&
    telemetry.sensorStatus === 'ok' &&
    telemetry.waterLevelPercent !== null;

  const isCritical =
    hasCalibratedReading &&
    (telemetry.waterLevelPercent as number) <= config.minAllowedLevelPercent;
  const isMedium =
    hasCalibratedReading &&
    !isCritical &&
    (telemetry.waterLevelPercent as number) <= config.mediumLevelPercent;

  const statusConfig = !isEsp32Connected
    ? {
        label: 'ESP32 Desconectado',
        color: 'text-rose-600 dark:text-rose-400',
        bg: 'bg-rose-50 dark:bg-rose-950/60',
        border: 'border-rose-200 dark:border-rose-900',
        dot: 'bg-rose-500',
        desc: 'Sin conexión HTTP con el ESP32. No hay mediciones en vivo.',
      }
    : isSensorFault
    ? {
        label: 'Sensor sin respuesta',
        color: 'text-rose-600 dark:text-rose-400',
        bg: 'bg-rose-50 dark:bg-rose-950/60',
        border: 'border-rose-200 dark:border-rose-900',
        dot: 'bg-rose-500',
        desc: 'Revisa el cableado del HC-SR04 (TRIG GPIO 18 / ECHO GPIO 19).',
      }
    : isUncalibrated
    ? {
        label: 'Sin calibrar',
        color: 'text-amber-600 dark:text-amber-400',
        bg: 'bg-amber-50 dark:bg-amber-950/60',
        border: 'border-amber-200 dark:border-amber-900',
        dot: 'bg-amber-500',
        desc: 'HC-SR04 activo. Configura distancia vacío/lleno en Ajustes.',
      }
    : isCritical
    ? {
        label: 'Nivel Crítico',
        color: 'text-rose-600 dark:text-rose-400',
        bg: 'bg-rose-50 dark:bg-rose-950/60',
        border: 'border-rose-200 dark:border-rose-900',
        dot: 'bg-rose-500',
        desc: `Reserva crítica (≤ ${config.minAllowedLevelPercent}%). LED integrado al 100%.`,
      }
    : isMedium
    ? {
        label: 'Nivel Medio',
        color: 'text-amber-600 dark:text-amber-400',
        bg: 'bg-amber-50 dark:bg-amber-950/60',
        border: 'border-amber-200 dark:border-amber-900',
        dot: 'bg-amber-500',
        desc: 'Reserva moderada. LED integrado al 30% de intensidad.',
      }
    : {
        label: 'Nivel Normal',
        color: 'text-emerald-600 dark:text-emerald-400',
        bg: 'bg-emerald-50 dark:bg-emerald-950/60',
        border: 'border-emerald-200 dark:border-emerald-900',
        dot: 'bg-emerald-500',
        desc: 'Operación normal con lectura real HC-SR04.',
      };

  const deniedPermissions = permissions.filter((p) => p.status === 'denied');
  const progressBarPct = hasCalibratedReading ? (telemetry.waterLevelPercent as number) : 0;

  return (
    <div className="flex-1 flex flex-col p-4 space-y-3.5 overflow-y-auto">
      {/* Top App Bar */}
      <div className="flex items-center justify-between pt-1">
        <div>
          <div className="flex items-center gap-1.5">
            <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
              {config.tankName}
            </h1>
            <span
              className={`w-2 h-2 rounded-full ${
                hasCalibratedReading && !telemetry.readingStale
                  ? 'bg-emerald-500'
                  : isUncalibrated
                  ? 'bg-amber-500'
                  : 'bg-rose-500'
              }`}
            />
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            <span>Telemetría real HC-SR04</span>
            <span>•</span>
            <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400 font-medium">
              <Flame className="w-3 h-3 fill-current" />
              <span>{telemetry.firebaseConnected ? 'Firebase RTDB' : 'RTDB Offline'}</span>
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setCurrentScreen('profile')}
            className="p-2.5 rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 shadow-xs hover:bg-slate-50 dark:hover:bg-slate-800 transition-all cursor-pointer"
            title="Perfil de usuario"
          >
            <User className="w-4 h-4" />
          </button>
          <button
            onClick={() => void handleRefresh()}
            disabled={isRefreshing}
            className={`p-2.5 rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 shadow-xs hover:bg-slate-50 dark:hover:bg-slate-800 transition-all cursor-pointer ${
              isRefreshing ? 'animate-spin text-sky-600' : ''
            }`}
            title="Consultar GET /api/sensor ahora"
          >
            <RotateCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Real Connection & Hardware Status Banner */}
      <ConnectionStatusBanner />

      {/* Explicit Hardware / Calibration Warnings */}
      {!isEsp32Connected && (
        <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900 flex items-center justify-between gap-2 text-xs text-rose-800 dark:text-rose-200">
          <div className="flex items-center gap-2 min-w-0">
            <AlertOctagon className="w-4 h-4 text-rose-600 shrink-0" />
            <span className="font-semibold truncate">
              SIN DATOS EN VIVO: Verifica IP {config.esp32Ip || '(sin configurar)'} y Wi-Fi 2.4 GHz
            </span>
          </div>
          <button
            onClick={() => setCurrentScreen('settings')}
            className="text-[11px] underline font-bold shrink-0 cursor-pointer"
          >
            Ajustes
          </button>
        </div>
      )}

      {isSensorFault && (
        <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900 flex items-center gap-2 text-xs text-rose-800 dark:text-rose-200">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
          <span className="font-semibold">
            SENSOR SIN RESPUESTA: HC-SR04 no detecta eco válido (2 - 400 cm). LED apagado por seguridad.
          </span>
        </div>
      )}

      {isUncalibrated && (
        <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-900 flex items-center justify-between gap-2 text-xs text-amber-800 dark:text-amber-200">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              <strong>SENSOR SIN CALIBRAR</strong> (Distancia: {telemetry.distanceCm ?? '—'} cm). Configura vacío y lleno.
            </span>
          </div>
          <button
            onClick={() => setCurrentScreen('settings')}
            className="px-2.5 py-1 rounded-xl bg-amber-600 text-white text-[11px] font-bold shrink-0 cursor-pointer"
          >
            Calibrar
          </button>
        </div>
      )}

      {isEsp32Connected && telemetry.readingStale && !isSensorFault && (
        <div className="p-2.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-amber-800 dark:text-amber-200 text-[11px] flex items-center gap-2">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
          <span>Lectura desactualizada (hace más de 10 segundos sin actualización válida).</span>
        </div>
      )}

      {deniedPermissions.length > 0 && (
        <div className="px-3 py-2 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-amber-800 dark:text-amber-300 text-[11px] flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 truncate">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            <span className="truncate">Permiso pendiente: {deniedPermissions[0].name}</span>
          </div>
        </div>
      )}

      {/* ========================================================
          HERO CARD: Nivel Real del Estanque
         ======================================================== */}
      <div
        className={`rounded-3xl border p-5 relative overflow-hidden transition-all ${
          config.darkMode
            ? 'bg-slate-900/90 border-slate-800 shadow-xl'
            : 'bg-white border-slate-200/90 shadow-xl shadow-slate-200/60'
        }`}
      >
        <div className="flex items-center justify-between mb-4 gap-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-sky-100 dark:bg-sky-950/80 text-sky-600 dark:text-sky-300 flex items-center justify-center">
              <Droplet className="w-4 h-4 fill-current" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Nivel Actual del Estanque
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Sensor HC-SR04 (GPIO 18 / 19)
              </p>
            </div>
          </div>

          <div
            className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold border ${statusConfig.bg} ${statusConfig.color} ${statusConfig.border}`}
          >
            <span className={`w-2 h-2 rounded-full ${statusConfig.dot}`} />
            <span>{statusConfig.label}</span>
          </div>
        </div>

        {/* Visual Tank + Real Telemetry Metrics */}
        <div className="grid grid-cols-12 gap-4 items-center my-2">
          <div className="col-span-5 flex flex-col items-center">
            <div className="relative w-28 h-44 rounded-2xl border-4 border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-950 p-0.5 overflow-hidden shadow-inner">
              <div className="absolute top-0 right-2 w-2 h-full bg-gradient-to-r from-transparent via-white/20 to-transparent z-20 pointer-events-none" />

              <WaterWave
                levelPercent={hasCalibratedReading ? telemetry.waterLevelPercent : null}
                isCritical={isCritical}
                isMedium={isMedium}
                isPumpOn={telemetry.pumpState}
                emptyLabel={
                  !isEsp32Connected
                    ? 'DESCONECTADO'
                    : isSensorFault
                    ? 'SIN SENSOR'
                    : isUncalibrated
                    ? 'SIN CALIBRAR'
                    : 'SIN DATOS'
                }
                className="w-full h-full rounded-xl"
              />

              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-12 h-2 bg-slate-700 dark:bg-slate-600 rounded-b-md z-20 flex justify-around items-center px-1">
                <div className="w-1.5 h-1 rounded-full bg-sky-400" />
                <div className="w-1.5 h-1 rounded-full bg-sky-400" />
              </div>
            </div>
            <span className="text-[10px] text-slate-400 font-mono mt-1 text-center">
              {config.capacityLiters
                ? `Capacidad: ${config.capacityLiters.toLocaleString()} L`
                : 'Capacidad: No configurada'}
            </span>
          </div>

          <div className="col-span-7 flex flex-col justify-center space-y-3">
            <div>
              <div className="flex items-baseline gap-1.5">
                <span
                  className={`text-4xl font-black tracking-tight font-sans ${
                    !hasCalibratedReading
                      ? 'text-slate-400 dark:text-slate-500'
                      : isCritical
                      ? 'text-rose-600 dark:text-rose-400'
                      : isMedium
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-sky-600 dark:text-sky-400'
                  }`}
                >
                  {hasCalibratedReading ? `${telemetry.waterLevelPercent}%` : '—'}
                </span>
                <span className="text-xs font-semibold text-slate-400">
                  {hasCalibratedReading
                    ? 'nivel real'
                    : isUncalibrated
                    ? 'SIN CALIBRAR'
                    : 'SIN DATOS'}
                </span>
              </div>
              <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mt-0.5">
                {statusConfig.desc}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800">
                <div className="text-[10px] text-slate-400 uppercase font-medium">Volumen</div>
                <div className="text-xs font-bold text-slate-800 dark:text-slate-200 font-mono">
                  {telemetry.liters !== null
                    ? `${telemetry.liters.toLocaleString()} L`
                    : config.capacityLiters
                    ? 'SIN DATOS'
                    : 'No configurada'}
                </div>
              </div>
              <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800">
                <div className="text-[10px] text-slate-400 uppercase font-medium">Distancia</div>
                <div className="text-xs font-bold text-slate-800 dark:text-slate-200 font-mono">
                  {telemetry.distanceCm !== null ? `${telemetry.distanceCm} cm` : 'SIN DATOS'}
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[10px] font-mono text-slate-400">
                <span>Crítico: {config.minAllowedLevelPercent}%</span>
                <span>Medio: {config.mediumLevelPercent}%</span>
                <span>Lleno: 100%</span>
              </div>
              <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden p-0.5 border border-slate-200 dark:border-slate-700">
                <div
                  className={`h-full rounded-full transition-all duration-700 ${
                    !hasCalibratedReading
                      ? 'bg-slate-400/40'
                      : isCritical
                      ? 'bg-rose-500'
                      : isMedium
                      ? 'bg-amber-500'
                      : 'bg-sky-500'
                  }`}
                  style={{ width: `${progressBarPct}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================
          CARD: Bomba de Agua (Desactivada por Seguridad)
         ======================================================== */}
      <div
        className={`p-4 rounded-3xl border transition-all ${
          config.darkMode
            ? 'bg-slate-900/90 border-slate-800 shadow-md'
            : 'bg-white border-slate-200/90 shadow-md'
        }`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center bg-slate-100 dark:bg-slate-800 text-slate-400">
              <Power className="w-6 h-6" />
            </div>

            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Bomba de Agua (Relé GPIO 26)
                </h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
                  DESACTIVADA POR SEGURIDAD
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Bloqueada físicamente hasta confirmar relé y alimentación.
              </p>
            </div>
          </div>

          <button
            onClick={() => setCurrentScreen('pump_control')}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
            title="Ver estado de seguridad de la bomba"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* ========================================================
          TARJETA DE ESTADO: LED INTEGRADO ESP32 (SOLO SENSOR REAL)
         ======================================================== */}
      <div
        className={`p-4 rounded-3xl border transition-all ${
          config.darkMode
            ? 'bg-slate-900/90 border-slate-800'
            : 'bg-white border-slate-200/90 shadow-xs'
        }`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-2xl flex items-center justify-center transition-all ${
                !isEsp32Connected || !telemetry.ledAlertEnabled || telemetry.ledDutyCyclePct === 0
                  ? 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                  : telemetry.ledDutyCyclePct <= 35
                  ? 'bg-amber-100 dark:bg-amber-950/80 text-amber-500 ring-2 ring-amber-500/30'
                  : 'bg-rose-500 text-white shadow-md shadow-rose-500/40 ring-2 ring-rose-500/50'
              }`}
            >
              <Lightbulb className={`w-5 h-5 ${telemetry.ledDutyCyclePct >= 95 ? 'animate-pulse' : ''}`} />
            </div>

            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-bold text-slate-900 dark:text-white">
                  LED Integrado ESP32 (GPIO {config.ledGpioPin || 2})
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase ${
                    !isEsp32Connected || !telemetry.ledAlertEnabled
                      ? 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                      : telemetry.ledDutyCyclePct === 0
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                      : telemetry.ledDutyCyclePct <= 35
                      ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                      : 'bg-rose-600 text-white'
                  }`}
                >
                  {!isEsp32Connected
                    ? 'Sin enlace'
                    : !telemetry.ledAlertEnabled
                    ? 'Desactivado'
                    : telemetry.ledDutyCyclePct === 0
                    ? '0% Apagado'
                    : telemetry.ledDutyCyclePct <= 35
                    ? '30% Brillo'
                    : '100% Brillo'}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Controlado por lectura real HC-SR04
                {' • '}
                <span className={isEsp32Connected ? 'text-emerald-500 font-semibold' : 'text-rose-500 font-semibold'}>
                  {isEsp32Connected ? 'ESP32 Conectado' : 'ESP32 Desconectado'}
                </span>
              </p>
            </div>
          </div>

          <button
            onClick={() => setCurrentScreen('settings')}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
            title="Configuración LED y calibración"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* ========================================================
          TELEMETRÍA SECUNDARIA REAL: Calibración HC-SR04 & Última Lectura
         ======================================================== */}
      <div className="grid grid-cols-2 gap-3">
        <div
          className={`p-4 rounded-3xl border ${
            config.darkMode
              ? 'bg-slate-900/90 border-slate-800'
              : 'bg-white border-slate-200/90 shadow-xs'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Columna / Calibración
            </span>
            <div className="p-1.5 rounded-lg bg-sky-50 dark:bg-sky-950 text-sky-600 dark:text-sky-400">
              <Ruler className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl font-bold text-slate-900 dark:text-white font-mono">
            {telemetry.waterColumnCm !== null ? `${telemetry.waterColumnCm} cm` : '—'}
          </div>
          <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 font-mono">
            {telemetry.calibrated && telemetry.emptyDistanceCm !== null && telemetry.fullDistanceCm !== null
              ? `Vacío ${telemetry.emptyDistanceCm} / Lleno ${telemetry.fullDistanceCm} cm`
              : 'Sin calibración guardada'}
          </div>
        </div>

        <div
          className={`p-4 rounded-3xl border ${
            config.darkMode
              ? 'bg-slate-900/90 border-slate-800'
              : 'bg-white border-slate-200/90 shadow-xs'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Última lectura real
            </span>
            <div className="p-1.5 rounded-lg bg-sky-50 dark:bg-sky-950 text-sky-600 dark:text-sky-400">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl font-bold text-slate-900 dark:text-white font-mono">
            {telemetry.lastValidReadingAt
              ? telemetry.lastValidReadingAt.toLocaleTimeString('es-ES', {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                })
              : 'Sin lectura'}
          </div>
          <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">
            Latencia HTTP:{' '}
            {telemetry.latencyMs !== null ? `${telemetry.latencyMs} ms` : '—'}
          </div>
        </div>
      </div>
    </div>
  );
};
