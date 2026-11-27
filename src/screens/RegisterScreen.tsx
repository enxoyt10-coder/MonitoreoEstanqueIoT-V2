import React, { useState } from 'react';
import {
  User,
  Mail,
  Lock,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Flame,
  RotateCw,
} from 'lucide-react';
import { useTank } from '../context/TankContext';

export const RegisterScreen: React.FC = () => {
  const { register, setCurrentScreen, config } = useTank();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [agreeTerms, setAgreeTerms] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !password || !confirmPassword) {
      setError('Por favor completa todos los campos requeridos.');
      return;
    }
    if (password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Las contraseñas no coinciden.');
      return;
    }
    if (!agreeTerms) {
      setError('Debes aceptar las políticas de telemetría IoT.');
      return;
    }

    setError('');
    setIsSubmitting(true);
    try {
      const res = await register(name, email, password);
      if (!res.success) {
        setError(res.error || 'No se pudo completar el registro en Firebase.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={`flex-1 flex flex-col justify-between p-6 overflow-y-auto ${
      config.darkMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-800'
    }`}>
      {/* Top Bar with back arrow */}
      <div className="pt-2 flex items-center justify-between">
        <button
          onClick={() => setCurrentScreen('login')}
          className="p-2 -ml-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Registro de Usuario
        </span>
        <div className="w-5" />
      </div>

      {/* Main Register Card */}
      <div className={`my-auto w-full max-w-sm mx-auto p-6 rounded-3xl border transition-all ${
        config.darkMode
          ? 'bg-slate-900/90 border-slate-800 shadow-xl'
          : 'bg-white border-slate-200/90 shadow-xl shadow-slate-200/50'
      }`}>
        <div className="mb-5">
          <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-[10px] font-medium text-amber-600 dark:text-amber-400 mb-2">
            <Flame className="w-3 h-3 fill-current" />
            <span>Firebase Authentication</span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Crear Cuenta
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Supervisa tu estanque y controla la bomba con tu cuenta Firebase
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900 flex items-center gap-2 text-rose-700 dark:text-rose-300 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleRegister} className="space-y-3.5">
          {/* Nombre */}
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1 ml-1">
              Nombre completo
            </label>
            <div className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl border transition-all focus-within:ring-2 focus-within:ring-sky-500 ${
              config.darkMode
                ? 'bg-slate-950 border-slate-800 text-slate-200'
                : 'bg-slate-50 border-slate-200 text-slate-900'
            }`}>
              <User className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setError('');
                }}
                placeholder="Nombre del operador"
                required
                className="w-full bg-transparent text-sm focus:outline-hidden placeholder:text-slate-400"
              />
            </div>
          </div>

          {/* Correo */}
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1 ml-1">
              Correo electrónico
            </label>
            <div className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl border transition-all focus-within:ring-2 focus-within:ring-sky-500 ${
              config.darkMode
                ? 'bg-slate-950 border-slate-800 text-slate-200'
                : 'bg-slate-50 border-slate-200 text-slate-900'
            }`}>
              <Mail className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError('');
                }}
                placeholder="correo@ejemplo.com"
                required
                className="w-full bg-transparent text-sm focus:outline-hidden placeholder:text-slate-400"
              />
            </div>
          </div>

          {/* Contraseña */}
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1 ml-1">
              Contraseña
            </label>
            <div className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl border transition-all focus-within:ring-2 focus-within:ring-sky-500 ${
              config.darkMode
                ? 'bg-slate-950 border-slate-800 text-slate-200'
                : 'bg-slate-50 border-slate-200 text-slate-900'
            }`}>
              <Lock className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError('');
                }}
                placeholder="Mínimo 6 caracteres"
                required
                className="w-full bg-transparent text-sm focus:outline-hidden placeholder:text-slate-400"
              />
            </div>
          </div>

          {/* Confirmar contraseña */}
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1 ml-1">
              Confirmar contraseña
            </label>
            <div className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl border transition-all focus-within:ring-2 focus-within:ring-sky-500 ${
              config.darkMode
                ? 'bg-slate-950 border-slate-800 text-slate-200'
                : 'bg-slate-50 border-slate-200 text-slate-900'
            }`}>
              <ShieldCheck className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  setError('');
                }}
                placeholder="Repite tu contraseña"
                required
                className="w-full bg-transparent text-sm focus:outline-hidden placeholder:text-slate-400"
              />
            </div>
          </div>

          {/* Terms checkbox */}
          <label className="flex items-start gap-2 pt-1 cursor-pointer">
            <input
              type="checkbox"
              checked={agreeTerms}
              onChange={(e) => setAgreeTerms(e.target.checked)}
              className="mt-0.5 rounded-md accent-sky-600"
            />
            <span className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight">
              Acepto registrar este usuario en Firebase Auth y almacenar los datos de telemetría.
            </span>
          </label>

          {/* Submit button */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full mt-2 py-3.5 rounded-full bg-sky-600 hover:bg-sky-700 active:scale-[0.99] text-white font-medium text-sm shadow-md shadow-sky-600/30 flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-70"
          >
            {isSubmitting ? (
              <>
                <RotateCw className="w-4 h-4 animate-spin" />
                <span>Registrando en Firebase...</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>Crear cuenta</span>
              </>
            )}
          </button>
        </form>

        <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800 text-center">
          <button
            type="button"
            onClick={() => setCurrentScreen('login')}
            className="text-xs font-medium text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
          >
            ¿Ya tienes cuenta? Inicia sesión aquí
          </button>
        </div>
      </div>

      <div className="pb-2 text-center text-[11px] text-slate-400">
        Material Design 3 • Firebase Authentication
      </div>
    </div>
  );
};
