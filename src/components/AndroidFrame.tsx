import React, { useState, useEffect } from 'react';
import { Capacitor } from '@capacitor/core';
import {
  Wifi,
  Signal,
  Smartphone,
  Maximize2,
  Code2,
  Sun,
  Moon,
  Droplet,
  Layers,
  ShieldCheck,
  FileCode2,
  Cpu,
} from 'lucide-react';
import { useTank } from '../context/TankContext';
import { ScreenType } from '../types';

interface AndroidFrameProps {
  children: React.ReactNode;
  onOpenJetpackModal: () => void;
  onOpenPermissionsModal: () => void;
  onOpenProtocolModal: () => void;
  onOpenEsp32CodeModal: () => void;
}

export const AndroidFrame: React.FC<AndroidFrameProps> = ({
  children,
  onOpenJetpackModal,
  onOpenPermissionsModal,
  onOpenProtocolModal,
  onOpenEsp32CodeModal,
}) => {
  const { currentScreen, setCurrentScreen, config, updateConfig } = useTank();
  const [currentTime, setCurrentTime] = useState('11:08');
  const [deviceFrameEnabled, setDeviceFrameEnabled] = useState(true);
  const isNative = Capacitor.isNativePlatform();

  useEffect(() => {
    const update = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
      );
    };
    update();
    const timer = setInterval(update, 10000);
    return () => clearInterval(timer);
  }, []);

  // When running inside Android Studio / Native APK, render clean native screen
  if (isNative) {
    return (
      <div className={`min-h-screen w-full flex flex-col ${config.darkMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'}`}>
        <div className="flex-1 overflow-y-auto overflow-x-hidden relative flex flex-col">
          {children}
        </div>
      </div>
    );
  }

  const screensList: { id: ScreenType; label: string }[] = [
    { id: 'splash', label: '1. Splash' },
    { id: 'dashboard', label: '2. Dashboard Principal' },
    { id: 'pump_control', label: '3. Control Bomba' },
    { id: 'alerts', label: '4. Alertas' },
    { id: 'history', label: '5. Historial' },
    { id: 'settings', label: '6. Configuración' },
    { id: 'profile', label: '7. Perfil' },
  ];

  return (
    <div className={`min-h-screen flex flex-col ${config.darkMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-100 text-slate-800'}`}>
      {/* Top Engineering & Demo Toolbar */}
      <header className={`border-b px-4 py-2 flex flex-wrap items-center justify-between gap-3 text-xs z-30 ${
        config.darkMode ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-700 shadow-xs'
      }`}>
        <div className="flex items-center gap-2.5">
          <div className="flex items-center justify-center w-8 h-8 rounded-xl bg-sky-500 text-white shadow-xs font-bold">
            <Droplet className="w-5 h-5 fill-current" />
          </div>
          <div>
            <div className="font-semibold text-sm flex items-center gap-1.5 text-sky-600 dark:text-sky-400">
              Water Tank Monitor
              <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded-full bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300 border border-sky-300 dark:border-sky-800">
                Material Design 3
              </span>
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              Clean Architecture • Kotlin Coroutines • ISO 27400
            </div>
          </div>
        </div>

        {/* Quick Screen Switcher Dropdown & Developer Tools */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700">
            <Layers className="w-3.5 h-3.5 text-slate-500" />
            <span className="text-[11px] font-medium hidden md:inline">Pantalla:</span>
            <select
              value={currentScreen}
              onChange={(e) => setCurrentScreen(e.target.value as ScreenType)}
              className="bg-transparent text-xs font-medium focus:outline-hidden cursor-pointer"
            >
              {screensList.map((s) => (
                <option key={s.id} value={s.id} className="dark:bg-slate-900 text-slate-800 dark:text-slate-200">
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          {/* Botón: Especificación Técnica & ISO 27400 */}
          <button
            onClick={onOpenProtocolModal}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-medium shadow-xs transition-colors cursor-pointer"
            title="Ver Arquitectura, Protocolo JSON y Seguridad ISO 27400"
          >
            <FileCode2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Doc. Técnica / ISO 27400</span>
            <span className="sm:hidden">Protocolo</span>
          </button>

          {/* Botón: Permisos Runtime Android */}
          <button
            onClick={onOpenPermissionsModal}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-medium transition-colors cursor-pointer"
            title="Gestionar permisos de Android"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-sky-400" />
            <span className="hidden sm:inline">Permisos Android</span>
          </button>

          {/* Botón: Código ESP32 (Arduino IDE) - Herramienta Dev */}
          <button
            onClick={onOpenEsp32CodeModal}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold shadow-xs transition-colors cursor-pointer"
            title="Abrir panel exclusivo para desarrollador: Código ESP32 (Arduino IDE)"
          >
            <Cpu className="w-3.5 h-3.5 text-slate-950" />
            <span className="hidden sm:inline">Código ESP32 (Arduino IDE)</span>
            <span className="sm:hidden">ESP32 .ino</span>
          </button>

          {/* Botón: Ver Código Jetpack Compose */}
          <button
            onClick={onOpenJetpackModal}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-medium shadow-xs transition-colors cursor-pointer"
            title="Ver código Kotlin Jetpack Compose para Android Studio"
          >
            <Code2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Código Compose</span>
          </button>

          {/* Modo Oscuro */}
          <button
            onClick={() => updateConfig({ darkMode: !config.darkMode })}
            className={`p-1.5 rounded-lg border cursor-pointer transition-colors ${
              config.darkMode
                ? 'bg-slate-800 border-slate-700 text-amber-400 hover:bg-slate-700'
                : 'bg-slate-100 border-slate-200 text-slate-600 hover:bg-slate-200'
            }`}
            title="Alternar Modo Claro / Oscuro MD3"
          >
            {config.darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Marco de teléfono */}
          <button
            onClick={() => setDeviceFrameEnabled((prev) => !prev)}
            className={`p-1.5 rounded-lg border cursor-pointer transition-colors hidden md:block ${
              deviceFrameEnabled
                ? 'bg-sky-50 dark:bg-sky-950/60 border-sky-300 text-sky-700 dark:text-sky-300'
                : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600'
            }`}
            title={deviceFrameEnabled ? 'Ver pantalla completa' : 'Ver en marco de smartphone Android'}
          >
            {deviceFrameEnabled ? <Maximize2 className="w-4 h-4" /> : <Smartphone className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Main Workspace: Device Frame or Full Screen */}
      <main className="flex-1 flex items-center justify-center p-0 md:p-6 overflow-x-hidden">
        {deviceFrameEnabled ? (
          /* Android Physical Device Frame Mockup */
          <div className="relative w-full max-w-[420px] h-[880px] max-h-[96vh] rounded-[48px] p-3 shadow-2xl transition-all duration-300 border-[10px] border-slate-900 dark:border-slate-800 bg-slate-900 flex flex-col overflow-hidden ring-1 ring-slate-800/40">
            {/* Top Physical Speaker */}
            <div className="absolute top-2 left-1/2 -translate-x-1/2 w-20 h-1 bg-slate-800 rounded-full z-40" />

            {/* Inner Android Display */}
            <div className={`relative w-full h-full rounded-[38px] overflow-hidden flex flex-col ${
              config.darkMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'
            }`}>
              {/* Android Status Bar */}
              <div className={`h-8 px-6 pt-1.5 flex items-center justify-between text-xs font-medium z-30 select-none ${
                config.darkMode ? 'bg-slate-950 text-slate-300' : 'bg-transparent text-slate-800'
              }`}>
                <span className="font-semibold tracking-tight text-[13px]">{currentTime}</span>

                {/* Front Camera Punch Hole */}
                <div className="w-3.5 h-3.5 rounded-full bg-black ring-1 ring-slate-700/60 flex items-center justify-center">
                  <div className="w-1 h-1 rounded-full bg-slate-900" />
                </div>

                <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                  <Signal className="w-3.5 h-3.5 text-current" />
                  <Wifi className="w-3.5 h-3.5 text-current" />
                  <span className="text-[10px] font-mono">HC-SR04</span>
                </div>
              </div>

              {/* App Screen Content */}
              <div className="flex-1 overflow-y-auto overflow-x-hidden relative flex flex-col">
                {children}
              </div>

              {/* Android Bottom Gesture Navigation Pill */}
              <div className={`h-4 flex items-center justify-center z-30 select-none ${
                config.darkMode ? 'bg-slate-950' : 'bg-transparent'
              }`}>
                <div className="w-28 h-1 rounded-full bg-slate-400/70 dark:bg-slate-600 hover:bg-slate-500 transition-colors" />
              </div>
            </div>
          </div>
        ) : (
          /* Full View Mode */
          <div className={`w-full max-w-2xl min-h-[820px] rounded-2xl shadow-xl flex flex-col overflow-hidden border ${
            config.darkMode ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'
          }`}>
            <div className="flex-1 overflow-y-auto relative flex flex-col">
              {children}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
