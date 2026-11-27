import React, { useState } from 'react';
import {
  User,
  Calendar,
  Phone,
  Edit3,
  Shield,
  Cpu,
  X,
} from 'lucide-react';
import { useTank } from '../context/TankContext';

export const ProfileScreen: React.FC = () => {
  const { user, updateProfile, config, telemetry, alerts } = useTank();

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
    });
    setEditModalOpen(false);
  };

  const isEsp32Connected = telemetry.esp32Status === 'connected';

  return (
    <div className="flex-1 flex flex-col p-4 space-y-4 overflow-y-auto">
      <div className="pt-1">
        <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
          Estación y Operador
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Monitoreo directo por Wi-Fi 2.4 GHz con ESP32
        </p>
      </div>

      {/* Main Profile Card */}
      <div
        className={`p-6 rounded-3xl border flex flex-col items-center text-center transition-all ${
          config.darkMode
            ? 'bg-slate-900/90 border-slate-800 shadow-xl'
            : 'bg-white border-slate-200/90 shadow-xl shadow-slate-200/60'
        }`}
      >
        <div className="w-20 h-20 rounded-full bg-sky-100 dark:bg-sky-950 text-sky-600 dark:text-sky-300 flex items-center justify-center ring-4 ring-sky-500/20 mb-3 overflow-hidden">
          {user?.avatarUrl ? (
            <img src={user.avatarUrl} alt={user.name} className="w-full h-full object-cover" />
          ) : (
            <User className="w-10 h-10" />
          )}
        </div>

        <h2 className="text-lg font-black text-slate-900 dark:text-white">
          {user?.name || 'Estación WaterTankMonitor'}
        </h2>
        <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono">
          {user?.email || 'Acceso directo local (sin inicio de sesión)'}
        </div>

        <div className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-50 dark:bg-sky-950 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800 text-xs font-semibold">
          <Shield className="w-3.5 h-3.5" />
          <span>{user?.role || 'Operador Local ESP32'}</span>
        </div>

        {user && (
          <button
            onClick={() => {
              setName(user.name || '');
              setEmail(user.email || '');
              setPhone(user.phone || '');
              setEditModalOpen(true);
            }}
            className="mt-5 w-full py-2.5 rounded-full border border-sky-300 dark:border-sky-800 bg-sky-50/50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 hover:bg-sky-100 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Editar perfil</span>
          </button>
        )}
      </div>

      {/* Account Info Card */}
      <div
        className={`p-4 rounded-3xl border ${
          config.darkMode ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200/90'
        } space-y-3`}
      >
        <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
          Detalles del Sistema
        </h3>

        <div className="space-y-2.5 text-xs">
          <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-slate-800">
            <span className="text-slate-500 dark:text-slate-400 flex items-center gap-2">
              <Calendar className="w-3.5 h-3.5 text-sky-500" />
              Fecha de registro
            </span>
            <span className="font-medium text-slate-800 dark:text-slate-200">
              {user?.registeredDate || 'No disponible'}
            </span>
          </div>

          <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-slate-800">
            <span className="text-slate-500 dark:text-slate-400 flex items-center gap-2">
              <Phone className="w-3.5 h-3.5 text-sky-500" />
              Teléfono de contacto
            </span>
            <span className="font-medium text-slate-800 dark:text-slate-200 font-mono">
              {user?.phone || 'Sin configurar'}
            </span>
          </div>

          <div className="flex items-center justify-between py-1">
            <span className="text-slate-500 dark:text-slate-400 flex items-center gap-2">
              <Cpu className="w-3.5 h-3.5 text-sky-500" />
              Dispositivo ESP32
            </span>
            <span
              className={`font-medium font-mono ${
                isEsp32Connected ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'
              }`}
            >
              {config.esp32Ip ? `${config.esp32Ip}:${config.esp32Port}` : 'IP sin configurar'}
            </span>
          </div>
        </div>
      </div>

      {/* Real System Summary */}
      <div className="grid grid-cols-2 gap-3">
        <div
          className={`p-3.5 rounded-2xl border ${
            config.darkMode ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200/90'
          }`}
        >
          <div className="text-[10px] text-slate-400 uppercase font-medium">Estado Hardware</div>
          <div className="text-sm font-bold text-slate-900 dark:text-white mt-1">
            {isEsp32Connected ? 'ESP32 En línea' : 'ESP32 Desconectado'}
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5">
            Sensor: {telemetry.sensorStatus.toUpperCase()}
          </div>
        </div>

        <div
          className={`p-3.5 rounded-2xl border ${
            config.darkMode ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200/90'
          }`}
        >
          <div className="text-[10px] text-slate-400 uppercase font-medium">Alertas Registradas</div>
          <div className="text-xl font-bold text-slate-900 dark:text-white mt-1 font-mono">
            {alerts.length}
          </div>
          <div className="text-[10px] text-slate-400 mt-0.5">Eventos en Firebase</div>
        </div>
      </div>

      {/* Edit Profile Modal */}
      {editModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 w-full max-w-sm shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Editar Perfil
              </h3>
              <button
                onClick={() => setEditModalOpen(false)}
                className="p-1 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1 ml-1">
                  Nombre completo
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="w-full px-3.5 py-2 rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1 ml-1">
                  Correo electrónico
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full px-3.5 py-2 rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1 ml-1">
                  Teléfono
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm focus:outline-hidden"
                />
              </div>

              <div className="flex gap-2 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setEditModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-xs font-medium bg-sky-600 hover:bg-sky-700 text-white shadow-xs cursor-pointer"
                >
                  Guardar cambios
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
