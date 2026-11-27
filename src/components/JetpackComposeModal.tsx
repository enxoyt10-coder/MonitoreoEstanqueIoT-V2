import React, { useState } from 'react';
import { X, Copy, Check, Code2, Layers, ShieldCheck, Sparkles, FolderGit2 } from 'lucide-react';
import { JETPACK_COMPOSE_SNIPPETS } from '../data/jetpackComposeSnippets';
import { ScreenType } from '../types';

interface JetpackComposeModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialScreen?: ScreenType;
}

export const JetpackComposeModal: React.FC<JetpackComposeModalProps> = ({
  isOpen,
  onClose,
  initialScreen = 'dashboard',
}) => {
  const [selectedScreen, setSelectedScreen] = useState<string>(initialScreen);
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const currentSnippet = JETPACK_COMPOSE_SNIPPETS[selectedScreen] || JETPACK_COMPOSE_SNIPPETS['dashboard'];

  const handleCopy = () => {
    navigator.clipboard.writeText(currentSnippet.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const screens = [
    { key: 'splash', label: '1. SplashScreen.kt' },
    { key: 'login', label: '2. LoginScreen.kt' },
    { key: 'register', label: '3. RegisterScreen.kt' },
    { key: 'dashboard', label: '4. DashboardScreen.kt' },
    { key: 'pump_control', label: '5. PumpControlScreen.kt' },
    { key: 'alerts', label: '6. AlertsScreen.kt' },
    { key: 'history', label: '7. HistoryScreen.kt' },
    { key: 'settings', label: '8. SettingsScreen.kt' },
    { key: 'profile', label: '9. ProfileScreen.kt' },
  ];

  const architectureFiles = [
    { key: 'security_manager', label: '🔒 SecurityManager.kt (ISO 27400)' },
    { key: 'view_model', label: '⚡ TankViewModel.kt (StateFlow)' },
    { key: 'repository', label: '🌐 Esp32Repository.kt (Dispatchers.IO)' },
    { key: 'manifest', label: '📜 AndroidManifest.xml (Permisos)' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-700 w-full max-w-4xl max-h-[92vh] rounded-3xl shadow-2xl flex flex-col overflow-hidden text-slate-100">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/90">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center text-white shadow-xs">
              <Code2 className="w-5 h-5" />
            </div>
            <div>
              <div className="font-bold text-base flex items-center gap-2 text-white">
                Código Kotlin / Jetpack Compose & Arquitectura
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-400 border border-emerald-800 font-mono">
                  Android Studio Ready
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Pantallas @Composable, ViewModel con Coroutines y EncryptedSharedPreferences (ISO 27400)
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Screen & Architecture Selector Tabs */}
        <div className="px-6 py-2.5 border-b border-slate-800 bg-slate-950/50 flex flex-col gap-2">
          {/* Screens group */}
          <div className="flex items-center gap-1.5 overflow-x-auto text-xs scrollbar-none">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider shrink-0 mr-1">
              Pantallas:
            </span>
            {screens.map((s) => (
              <button
                key={s.key}
                onClick={() => setSelectedScreen(s.key)}
                className={`px-2.5 py-1 rounded-xl font-medium transition-all whitespace-nowrap cursor-pointer ${
                  selectedScreen === s.key
                    ? 'bg-sky-600 text-white shadow-xs'
                    : 'bg-slate-800/80 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          {/* Architecture group */}
          <div className="flex items-center gap-1.5 overflow-x-auto text-xs scrollbar-none pt-1 border-t border-slate-800/60">
            <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider shrink-0 mr-1">
              Arquitectura & Seguridad:
            </span>
            {architectureFiles.map((s) => (
              <button
                key={s.key}
                onClick={() => setSelectedScreen(s.key)}
                className={`px-2.5 py-1 rounded-xl font-medium transition-all whitespace-nowrap cursor-pointer ${
                  selectedScreen === s.key
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-slate-800/90 text-emerald-300 hover:bg-slate-800 border border-emerald-900/50'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-6 font-mono text-xs space-y-4">
          {/* Dependencies Box */}
          <div className="bg-slate-950 rounded-2xl p-4 border border-slate-800">
            <div className="text-[11px] font-sans font-semibold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <span>Dependencias recomendadas (build.gradle.kts)</span>
            </div>
            <pre className="text-emerald-400 font-mono text-xs overflow-x-auto leading-relaxed">
              {currentSnippet.dependencies}
            </pre>
          </div>

          {/* Code Viewer */}
          <div className="bg-slate-950 rounded-2xl p-4 border border-slate-800 relative group">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-800 font-sans text-xs">
              <span className="font-semibold text-sky-400">{currentSnippet.title}</span>
              <button
                onClick={handleCopy}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-medium text-xs shadow-xs transition-all cursor-pointer active:scale-95"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? '¡Copiado!' : 'Copiar código'}</span>
              </button>
            </div>
            <pre className="text-slate-200 font-mono text-[12px] overflow-x-auto leading-relaxed whitespace-pre selection:bg-sky-500 selection:text-white">
              {currentSnippet.code}
            </pre>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-800 bg-slate-950 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <div className="flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span>Código preparado para compilar en Android Studio Iguana / Jellyfish con Kotlin 1.9+.</span>
          </div>
          <button
            onClick={handleCopy}
            className="px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-medium flex items-center gap-2 cursor-pointer transition-colors"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Copiar {currentSnippet.title}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
