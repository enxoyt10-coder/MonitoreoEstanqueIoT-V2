import React, { useState } from 'react';
import {
  Power,
  ShieldAlert,
  Lock,
  Info,
  AlertTriangle,
} from 'lucide-react';
import { useTank } from '../context/TankContext';

export const PumpControlScreen: React.FC = () => {
  const { telemetry, config, togglePump } = useTank();
  const [notice, setNotice] = useState<string | null>(null);

  const handleAttemptToggle = async () => {
    const res = await togglePump(true);
    if (!res.success && res.reason) {
      setNotice(res.reason);
      setTimeout(() => setNotice(null), 5000);
    }
  };

  return (
    <div className="flex-1 flex flex-col p-4 space-y-4 overflow-y-auto">
      <div className="pt-1">
        <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
          Bomba de Agua (GPIO 26)
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Estado eléctrico real y bloqueo preventivo de relé
        </p>
      </div>

      {/* Security Lock Banner */}
      <div className="p-4 rounded-3xl bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-900 text-amber-900 dark:text-amber-200 space-y-2">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-xl bg-amber-600 text-white shrink-0">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider">
              Control Físico Desactivado por Seguridad
            </h3>
            <p className="text-xs mt-0.5">
              La activación del relé en <strong>GPIO 26</strong> está bloqueada tanto en el firmware ESP32 (<code>HTTP 423</code>) como en la app hasta verificar el cableado eléctrico real, alimentación y polaridad del módulo relé.
            </p>
          </div>
        </div>
      </div>

      {notice && (
        <div className="p-3 rounded-2xl bg-rose-600 text-white text-xs font-medium shadow-md flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Hero Card */}
      <div
        className={`p-6 rounded-3xl border flex flex-col items-center text-center transition-all ${
          config.darkMode
            ? 'bg-slate-900/90 border-slate-800 shadow-xl'
            : 'bg-white border-slate-200/90 shadow-xl shadow-slate-200/60'
        }`}
      >
        <div className="w-28 h-28 rounded-full flex items-center justify-center bg-slate-100 dark:bg-slate-800 text-slate-400 ring-8 ring-slate-50 dark:ring-slate-900 my-2">
          <Power className="w-14 h-14" />
        </div>

        <div className="mt-4">
          <div className="text-xl font-black tracking-tight text-slate-900 dark:text-white">
            BOMBA BLOQUEADA / APAGADA
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Relé físico en GPIO 26 en estado seguro (OFF)
          </p>
        </div>

        <button
          onClick={() => void handleAttemptToggle()}
          disabled={!telemetry.pumpPhysicalEnabled}
          className="mt-6 flex items-center gap-2.5 py-2.5 px-5 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-xs font-bold border border-slate-300 dark:border-slate-700 cursor-not-allowed opacity-75"
        >
          <Lock className="w-4 h-4" />
          <span>Activación deshabilitada</span>
        </button>

        <div className="mt-4 w-full grid grid-cols-2 gap-2 text-left">
          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <div className="text-[10px] text-slate-400 uppercase font-medium">Nivel HC-SR04</div>
            <div className="text-sm font-bold font-mono text-slate-800 dark:text-slate-200 mt-0.5">
              {telemetry.waterLevelPercent !== null ? `${telemetry.waterLevelPercent}%` : 'SIN DATOS'}
            </div>
          </div>
          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <div className="text-[10px] text-slate-400 uppercase font-medium">Sensor Consumo/Caudal</div>
            <div className="text-sm font-bold font-mono text-slate-500 dark:text-slate-400 mt-0.5">
              No instalado
            </div>
          </div>
        </div>
      </div>

      {/* Note */}
      <div className="p-3.5 rounded-2xl bg-sky-50 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-900 text-sky-900 dark:text-sky-200 text-xs flex items-start gap-2.5">
        <Info className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
        <div className="text-[11px] leading-relaxed">
          Cuando conectes físicamente un módulo relé optoacoplado en GPIO 26 y valides que el nivel del HC-SR04 es estable, podrás habilitar{' '}
          <code>PUMP_RELAY_PHYSICAL_ENABLED</code> en el firmware tras comprobar polaridad (activo ALTO o BAJO).
        </div>
      </div>
    </div>
  );
};
