import React, { useState } from 'react';
import {
  ShieldAlert,
  ShieldCheck,
  Bell,
  Wifi,
  Bluetooth,
  X,
  Check,
  AlertTriangle,
  Settings,
  Info,
} from 'lucide-react';
import { useTank } from '../context/TankContext';
import { AndroidPermissionState } from '../types';

interface RuntimePermissionsDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

export const RuntimePermissionsDialog: React.FC<RuntimePermissionsDialogProps> = ({
  isOpen,
  onClose,
}) => {
  const { permissions, requestPermission, revokePermission, grantAllPermissions } = useTank();
  const [activeRationale, setActiveRationale] = useState<AndroidPermissionState | null>(null);

  if (!isOpen) return null;

  const deniedPermissions = permissions.filter((p) => p.status === 'denied');

  const getPermIcon = (id: AndroidPermissionState['id']) => {
    switch (id) {
      case 'POST_NOTIFICATIONS':
        return <Bell className="w-4 h-4 text-sky-500" />;
      case 'NEARBY_WIFI_DEVICES':
        return <Wifi className="w-4 h-4 text-emerald-500" />;
      case 'BLUETOOTH_CONNECT':
        return <Bluetooth className="w-4 h-4 text-blue-500" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-700 w-full max-w-lg rounded-3xl shadow-2xl flex flex-col overflow-hidden text-slate-100">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/90">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-sky-600 flex items-center justify-center text-white shadow-xs">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="font-bold text-base flex items-center gap-2 text-white">
                Permisos de Android (Runtime)
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-sky-950 text-sky-400 border border-sky-800 font-mono">
                  API 33/34
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Gestión segura de permisos con manejo de denegación sin cierre ni fallos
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

        {/* Content */}
        <div className="p-6 space-y-4 overflow-y-auto max-h-[75vh]">
          {/* Denial Warning Banner if any permission is denied */}
          {deniedPermissions.length > 0 && (
            <div className="p-3.5 rounded-2xl bg-amber-950/70 border border-amber-800 text-amber-200 text-xs space-y-1">
              <div className="flex items-center gap-2 font-bold text-amber-300">
                <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400" />
                <span>Funcionalidad limitada temporalmente</span>
              </div>
              <p className="text-[11px] leading-relaxed opacity-90">
                La aplicación continuará funcionando de forma segura. Las funciones que dependen de permisos denegados permanecerán inactivas hasta que el usuario decida concederlos.
              </p>
            </div>
          )}

          {/* List of Permissions */}
          <div className="space-y-3">
            {permissions.map((perm) => {
              const isGranted = perm.status === 'granted';

              return (
                <div
                  key={perm.id}
                  className={`p-3.5 rounded-2xl border transition-all ${
                    isGranted
                      ? 'bg-slate-950/90 border-slate-800 text-slate-200'
                      : 'bg-rose-950/30 border-rose-900/60 text-slate-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <div className="p-2 rounded-xl bg-slate-900 border border-slate-800 shrink-0 mt-0.5">
                        {getPermIcon(perm.id)}
                      </div>
                      <div>
                        <div className="text-xs font-bold text-white flex items-center gap-1.5">
                          <span>{perm.name}</span>
                          <span
                            className={`text-[9px] px-1.5 py-0.2 rounded-full font-mono ${
                              isGranted
                                ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                                : 'bg-rose-950 text-rose-400 border border-rose-800'
                            }`}
                          >
                            {isGranted ? 'Concedido' : 'Denegado'}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                          {perm.description}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 flex items-center gap-1.5">
                      {isGranted ? (
                        <button
                          onClick={() => revokePermission(perm.id)}
                          className="px-2.5 py-1 rounded-xl bg-slate-800 hover:bg-rose-950 hover:text-rose-300 border border-slate-700 text-[11px] font-medium transition-colors cursor-pointer"
                        >
                          Revocar
                        </button>
                      ) : (
                        <button
                          onClick={() => requestPermission(perm.id)}
                          className="px-2.5 py-1 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-semibold transition-colors shadow-xs cursor-pointer"
                        >
                          Conceder
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Android Jetpack Compose code rationale explanation */}
          <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 text-xs text-slate-400 space-y-1.5">
            <div className="flex items-center gap-1.5 font-semibold text-slate-300">
              <Info className="w-3.5 h-3.5 text-sky-400" />
              <span>Patrón de permisos en Jetpack Compose</span>
            </div>
            <p className="text-[11px] leading-relaxed">
              En Android Studio se implementa mediante `rememberMultiplePermissionsState` o `ActivityResultContracts.RequestMultiplePermissions()`. Si el usuario deniega el permiso permanentemente, el botón redirige de forma segura a `Settings.ACTION_APPLICATION_DETAILS_SETTINGS` sin interrumpir el ciclo de vida del ViewModel.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-800 bg-slate-950 flex items-center justify-between text-xs">
          <button
            onClick={grantAllPermissions}
            className="text-sky-400 hover:text-sky-300 font-medium cursor-pointer"
          >
            Conceder todos los permisos
          </button>

          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-medium cursor-pointer transition-colors"
          >
            Listo
          </button>
        </div>
      </div>
    </div>
  );
};
