import React, { useState, useEffect } from 'react';
import {
  Bell,
  Sun,
  Moon,
  Shield,
  Save,
  Check,
  Droplet,
  Lightbulb,
  Activity,
  Wifi,
  KeyRound,
  Ruler,
  User,
} from 'lucide-react';
import { useTank } from '../context/TankContext';
import { pingEsp32Detailed, isValidIpv4 } from '../services/esp32HttpService';
import { validateCalibration } from '../services/sensorCalculations';

export const SettingsScreen: React.FC = () => {
  const {
    config,
    updateConfig,
    setCurrentScreen,
    telemetry,
    saveTankCalibration,
    updateLedSettings,
  } = useTank();

  const [tankName, setTankName] = useState(config.tankName);
  const [capacityLiters, setCapacityLiters] = useState(
    config.capacityLiters !== null ? String(config.capacityLiters) : ''
  );
  const [emptyDistanceCm, setEmptyDistanceCm] = useState(
    config.emptyDistanceCm !== null ? String(config.emptyDistanceCm) : ''
  );
  const [fullDistanceCm, setFullDistanceCm] = useState(
    config.fullDistanceCm !== null ? String(config.fullDistanceCm) : ''
  );
  const [minAllowedLevel, setMinAllowedLevel] = useState(config.minAllowedLevelPercent);
  const [mediumLevel, setMediumLevel] = useState(config.mediumLevelPercent);
  const [esp32Ip, setEsp32Ip] = useState(config.esp32Ip);
  const [esp32Port, setEsp32Port] = useState(String(config.esp32Port || 8080));
  const [pollIntervalSec, setPollIntervalSec] = useState(String(config.pollIntervalSec || 3));
  const [esp32AuthToken, setEsp32AuthToken] = useState(config.esp32AuthToken || '');
  const [ledAlertEnabled, setLedAlertEnabled] = useState(config.ledAlertEnabled ?? true);

  const [savedSuccess, setSavedSuccess] = useState(false);
  const [savingCalibration, setSavingCalibration] = useState(false);
  const [calibrationFeedback, setCalibrationFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [healthResult, setHealthResult] = useState<{ ok: boolean; text: string } | null>(null);

  // Sync calibration inputs when ESP32 reports persisted NVS calibration
  useEffect(() => {
    if (config.emptyDistanceCm !== null && emptyDistanceCm === '') {
      setEmptyDistanceCm(String(config.emptyDistanceCm));
    }
    if (config.fullDistanceCm !== null && fullDistanceCm === '') {
      setFullDistanceCm(String(config.fullDistanceCm));
    }
  }, [config.emptyDistanceCm, config.fullDistanceCm, emptyDistanceCm, fullDistanceCm]);

  const handleTestHealth = async () => {
    const cleanIp = esp32Ip.trim();
    const portNum = Number(esp32Port) || 8080;
    if (!isValidIpv4(cleanIp)) {
      setHealthResult({ ok: false, text: 'Ingresa una dirección IPv4 válida del ESP32 (ej. 192.168.1.50).' });
      return;
    }
    updateConfig({
      esp32Ip: cleanIp,
      esp32Port: portNum,
      esp32AuthToken: esp32AuthToken.trim(),
    });
    setHealthResult({ ok: false, text: `Consultando GET http://${cleanIp}:${portNum}/api/sensor ...` });
    const res = await pingEsp32Detailed(cleanIp, portNum);
    setHealthResult({ ok: res.reachable, text: res.message });
  };

  const handleSaveCalibration = async () => {
    const emptyNum = Number(emptyDistanceCm);
    const fullNum = Number(fullDistanceCm);
    const check = validateCalibration(emptyNum, fullNum);
    if (!check.valid) {
      setCalibrationFeedback({ ok: false, text: check.error || 'Calibración inválida.' });
      return;
    }

    // Ensure current IP/Port/Token are synced before posting
    const cleanIp = esp32Ip.trim();
    const portNum = Number(esp32Port) || 8080;
    const cleanToken = esp32AuthToken.trim();
    updateConfig({
      esp32Ip: cleanIp,
      esp32Port: portNum,
      esp32AuthToken: cleanToken,
    });

    setSavingCalibration(true);
    setCalibrationFeedback({ ok: false, text: 'Guardando calibración en memoria NVS del ESP32...' });
    try {
      const res = await saveTankCalibration(emptyNum, fullNum, {
        esp32Ip: cleanIp,
        esp32Port: portNum,
        authToken: cleanToken,
      });
      setCalibrationFeedback({ ok: res.success, text: res.message });
    } finally {
      setSavingCalibration(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanIp = esp32Ip.trim();
    const portNum = Number(esp32Port);
    const pollNum = Math.max(2, Math.min(10, Number(pollIntervalSec) || 3));

    if (cleanIp && !isValidIpv4(cleanIp)) {
      setHealthResult({ ok: false, text: 'La dirección IPv4 del ESP32 no es válida.' });
      return;
    }
    if (!Number.isInteger(portNum) || portNum < 1 || portNum > 65535) {
      setHealthResult({ ok: false, text: 'El puerto debe estar entre 1 y 65535.' });
      return;
    }

    const parsedCap = capacityLiters.trim() ? Number(capacityLiters) : null;
    if (parsedCap !== null && (!Number.isFinite(parsedCap) || parsedCap <= 0)) {
      setHealthResult({ ok: false, text: 'La capacidad en litros debe ser mayor que 0 o dejarse vacía.' });
      return;
    }

    updateConfig({
      tankName: tankName.trim() || 'Estanque Principal',
      capacityLiters: parsedCap,
      minAllowedLevelPercent: minAllowedLevel,
      mediumLevelPercent: mediumLevel,
      esp32Ip: cleanIp,
      esp32Port: portNum,
      pollIntervalSec: pollNum,
      esp32AuthToken: esp32AuthToken.trim(),
      ledAlertEnabled,
      ledGpioPin: 2,
    });

    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2200);
  };

  const isEsp32Connected = telemetry.esp32Status === 'connected';

  return (
    <div className="flex-1 flex flex-col p-4 space-y-4 overflow-y-auto">
      {/* Top Header */}
      <div className="flex items-center justify-between pt-1">
        <div>
          <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
            Ajustes y Calibración Real
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Conexión Wi-Fi ESP32, calibración HC-SR04 y umbrales
          </p>
        </div>

        {savedSuccess && (
          <span className="flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400 font-medium">
            <Check className="w-3.5 h-3.5" />
            <span>Guardado</span>
          </span>
        )}
      </div>

      <form onSubmit={handleSave} className="space-y-4 flex-1">
        {/* RED WI-FI LOCAL DEL ESP32 */}
        <div
          className={`p-4 rounded-3xl border ${
            config.darkMode ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200/90 shadow-sm'
          } space-y-3`}
        >
          <div className="flex items-center justify-between mb-1">
            <div className="flex items-center gap-2">
              <Wifi className="w-4 h-4 text-sky-500" />
              <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                Conexión Wi-Fi 2.4 GHz (ESP32)
              </h3>
            </div>
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                isEsp32Connected
                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                  : 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
              }`}
            >
              {isEsp32Connected ? 'En línea' : 'Desconectado'}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1 ml-1">
                IP del ESP32
              </label>
              <input
                type="text"
                value={esp32Ip}
                onChange={(e) => setEsp32Ip(e.target.value)}
                placeholder="Ej: 192.168.1.50"
                className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-mono focus:outline-hidden focus:ring-2 focus:ring-sky-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1 ml-1">
                Puerto
              </label>
              <input
                type="number"
                value={esp32Port}
                onChange={(e) => setEsp32Port(e.target.value)}
                placeholder="8080"
                className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-mono focus:outline-hidden focus:ring-2 focus:ring-sky-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 mb-1 ml-1">
                <KeyRound className="w-3.5 h-3.5 text-amber-500" />
                <span>Token API (X-API-Key)</span>
              </label>
              <input
                type="password"
                value={esp32AuthToken}
                onChange={(e) => setEsp32AuthToken(e.target.value)}
                placeholder="API_AUTH_TOKEN del firmware"
                className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-mono focus:outline-hidden focus:ring-2 focus:ring-sky-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1 ml-1">
                Polling (seg)
              </label>
              <select
                value={pollIntervalSec}
                onChange={(e) => setPollIntervalSec(e.target.value)}
                className="w-full px-3 py-2.5 rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-mono focus:outline-hidden"
              >
                <option value="2">2 s</option>
                <option value="3">3 s</option>
                <option value="5">5 s</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => void handleTestHealth()}
              className="px-3 py-1.5 rounded-xl bg-sky-500/10 hover:bg-sky-500/20 border border-sky-500/30 text-sky-700 dark:text-sky-300 text-[11px] font-semibold cursor-pointer transition-colors"
            >
              Probar /api/sensor
            </button>
            <span className="text-[10px] text-slate-500 font-mono">
              GET /api/sensor • POST /api/calibration
            </span>
          </div>

          {healthResult && (
            <div
              className={`text-[10px] font-mono px-2.5 py-1.5 rounded-xl border ${
                healthResult.ok
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                  : 'bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-300'
              }`}
            >
              {healthResult.text}
            </div>
          )}
        </div>

        {/* CALIBRACIÓN REAL DEL SENSOR HC-SR04 */}
        <div
          className={`p-4 rounded-3xl border ${
            config.darkMode ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200/90 shadow-sm'
          } space-y-3`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Ruler className="w-4 h-4 text-sky-600" />
              <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                Calibración Estanque (HC-SR04 Superior)
              </h3>
            </div>
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                telemetry.calibrated
                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                  : 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
              }`}
            >
              {telemetry.calibrated ? 'Calibrado en ESP32' : 'Sin calibrar'}
            </span>
          </div>

          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
            Mide desde el sensor HC-SR04 montado arriba hacia la superficie del agua. La distancia{' '}
            <strong>vacío</strong> debe ser mayor que la distancia <strong>lleno</strong> (ej: 180 cm vacío, 20 cm lleno).
          </p>

          {/* Asistente con lectura en vivo */}
          <div className="p-3 rounded-2xl bg-slate-100/80 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-600 dark:text-slate-300 font-medium">
                Lectura actual HC-SR04:
              </span>
              <span className="font-mono font-bold text-sky-600 dark:text-sky-400">
                {telemetry.distanceCm !== null ? `${telemetry.distanceCm} cm` : 'SIN LECTURA'}
              </span>
            </div>
            {telemetry.distanceCm !== null && (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setEmptyDistanceCm(String(telemetry.distanceCm))}
                  className="py-1.5 px-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-sky-500 cursor-pointer"
                >
                  Fijar como Vacío ({telemetry.distanceCm} cm)
                </button>
                <button
                  type="button"
                  onClick={() => setFullDistanceCm(String(telemetry.distanceCm))}
                  className="py-1.5 px-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-sky-500 cursor-pointer"
                >
                  Fijar como Lleno ({telemetry.distanceCm} cm)
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1 ml-1">
                Distancia Vacío (cm)
              </label>
              <input
                type="number"
                step="0.1"
                value={emptyDistanceCm}
                onChange={(e) => setEmptyDistanceCm(e.target.value)}
                placeholder="Ej: 180"
                className="w-full px-3.5 py-2 rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-mono focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1 ml-1">
                Distancia Lleno (cm)
              </label>
              <input
                type="number"
                step="0.1"
                value={fullDistanceCm}
                onChange={(e) => setFullDistanceCm(e.target.value)}
                placeholder="Ej: 20"
                className="w-full px-3.5 py-2 rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-mono focus:outline-hidden"
              />
            </div>
          </div>

          <button
            type="button"
            disabled={savingCalibration}
            onClick={() => void handleSaveCalibration()}
            className="w-full py-2.5 rounded-2xl bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white text-xs font-bold shadow-xs flex items-center justify-center gap-2 cursor-pointer"
          >
            <Activity className={`w-4 h-4 ${savingCalibration ? 'animate-spin' : ''}`} />
            <span>Guardar Calibración en ESP32</span>
          </button>

          {calibrationFeedback && (
            <div
              className={`text-[11px] font-mono px-3 py-2 rounded-xl border ${
                calibrationFeedback.ok
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                  : 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300'
              }`}
            >
              {calibrationFeedback.text}
            </div>
          )}
        </div>

        {/* IDENTIFICACIÓN Y CAPACIDAD OPCIONAL */}
        <div
          className={`p-4 rounded-3xl border ${
            config.darkMode ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200/90 shadow-sm'
          } space-y-3`}
        >
          <div className="flex items-center gap-2 mb-1">
            <Droplet className="w-4 h-4 text-sky-600" />
            <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
              Datos del Estanque
            </h3>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1 ml-1">
              Nombre del estanque
            </label>
            <input
              type="text"
              value={tankName}
              onChange={(e) => setTankName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm focus:outline-hidden focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1 ml-1">
              Capacidad total en Litros (Opcional)
            </label>
            <input
              type="number"
              min="1"
              value={capacityLiters}
              onChange={(e) => setCapacityLiters(e.target.value)}
              placeholder="Dejar vacío si no deseas mostrar litros"
              className="w-full px-3.5 py-2 rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-mono focus:outline-hidden"
            />
          </div>
        </div>

        {/* UMBRALES DE ALERTA */}
        <div
          className={`p-4 rounded-3xl border ${
            config.darkMode ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200/90 shadow-sm'
          } space-y-4`}
        >
          <div className="flex items-center gap-2 mb-1">
            <Shield className="w-4 h-4 text-rose-600" />
            <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
              Umbrales de Alerta y LED
            </h3>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700 dark:text-slate-300">
                Nivel crítico (LED 100%):
              </span>
              <span className="font-bold text-rose-600 dark:text-rose-400 font-mono text-sm">
                ≤ {minAllowedLevel}%
              </span>
            </div>
            <input
              type="range"
              min="5"
              max="30"
              value={minAllowedLevel}
              onChange={(e) => setMinAllowedLevel(Number(e.target.value))}
              className="w-full accent-rose-500 cursor-pointer h-2 bg-slate-200 dark:bg-slate-800 rounded-lg"
            />
          </div>

          <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700 dark:text-slate-300">
                Nivel medio (LED 30%):
              </span>
              <span className="font-bold text-amber-600 dark:text-amber-400 font-mono text-sm">
                ≤ {mediumLevel}%
              </span>
            </div>
            <input
              type="range"
              min="30"
              max="60"
              value={mediumLevel}
              onChange={(e) => setMediumLevel(Number(e.target.value))}
              className="w-full accent-amber-500 cursor-pointer h-2 bg-slate-200 dark:bg-slate-800 rounded-lg"
            />
          </div>
        </div>

        {/* LED INTEGRADO ESP32 (SIN SIMULACIÓN) */}
        <div
          className={`p-4 rounded-3xl border ${
            config.darkMode ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200/90 shadow-sm'
          } space-y-3`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Lightbulb className={`w-4 h-4 ${ledAlertEnabled ? 'text-amber-500' : 'text-slate-400'}`} />
              <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                LED Integrado ESP32 (GPIO 2)
              </h3>
            </div>

            <button
              type="button"
              onClick={() => {
                const next = !ledAlertEnabled;
                setLedAlertEnabled(next);
                void updateLedSettings(next);
              }}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${
                ledAlertEnabled ? 'bg-amber-500' : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-md transition-transform duration-200 ${
                  ledAlertEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
            Controlado automáticamente en el firmware según la lectura real calibrada del HC-SR04: Normal (&gt;{mediumLevel}%): 0% • Medio: 30% • Crítico (≤{minAllowedLevel}%): 100%. Permanece apagado si el sensor falla o está sin calibrar.
          </p>

          {telemetry.lastLedCommandSent && (
            <div className="text-[10px] font-mono px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
              Estado LED ESP32: {telemetry.lastLedCommandSent}
            </div>
          )}
        </div>

        {/* PREFERENCIAS */}
        <div
          className={`p-4 rounded-3xl border ${
            config.darkMode ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200/90 shadow-sm'
          } space-y-3`}
        >
          <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider mb-1">
            Preferencias y Cuenta
          </h3>

          <div className="flex items-center justify-between py-1">
            <div className="flex items-center gap-2.5">
              {config.darkMode ? (
                <Moon className="w-4 h-4 text-sky-400" />
              ) : (
                <Sun className="w-4 h-4 text-amber-500" />
              )}
              <span className="text-xs font-medium text-slate-800 dark:text-slate-200">
                Modo oscuro
              </span>
            </div>

            <button
              type="button"
              onClick={() => updateConfig({ darkMode: !config.darkMode })}
              className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors cursor-pointer ${
                config.darkMode ? 'bg-sky-600' : 'bg-slate-300'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-md transition-transform duration-200 ${
                  config.darkMode ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between py-1 border-t border-slate-200 dark:border-slate-800 pt-2">
            <div className="flex items-center gap-2.5">
              <Bell className="w-4 h-4 text-sky-500" />
              <span className="text-xs font-medium text-slate-800 dark:text-slate-200">
                Notificaciones de alertas reales
              </span>
            </div>

            <button
              type="button"
              onClick={() => updateConfig({ notificationsEnabled: !config.notificationsEnabled })}
              className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors cursor-pointer ${
                config.notificationsEnabled ? 'bg-sky-600' : 'bg-slate-300'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-md transition-transform duration-200 ${
                  config.notificationsEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setCurrentScreen('profile')}
            className="w-full py-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center justify-center gap-2 cursor-pointer"
          >
            <User className="w-4 h-4 text-sky-500" />
            <span>Ver perfil de operador</span>
          </button>
        </div>

        {/* Save button */}
        <button
          type="submit"
          className="w-full py-3 rounded-full bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold shadow-md shadow-sky-600/30 flex items-center justify-center gap-2 transition-all cursor-pointer"
        >
          <Save className="w-4 h-4" />
          <span>Guardar Ajustes de Red y Preferencias</span>
        </button>
      </form>
    </div>
  );
};
