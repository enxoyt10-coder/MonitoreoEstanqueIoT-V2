import React, { useState } from 'react';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  Droplet,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Flame,
  RotateCw,
} from 'lucide-react';
import { useTank } from '../context/TankContext';
import { sendFirebasePasswordReset } from '../services/authService';

export const LoginScreen: React.FC = () => {
  const { login, setCurrentScreen, config } = useTank();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [forgotModalOpen, setForgotModalOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [resetSuccess, setResetSuccess] = useState(false);
  const [resetError, setResetError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Por favor complete todos los campos.');
      return;
    }
    setError('');
    setIsSubmitting(true);
    try {
      const res = await login(email, password);
      if (!res.success) {
        setError(res.error || 'Credenciales inválidas.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSendReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail) return;
    setResetError('');
    const res = await sendFirebasePasswordReset(forgotEmail);
    if (res.success) {
      setResetSuccess(true);
      setTimeout(() => {
        setForgotModalOpen(false);
        setResetSuccess(false);
        setForgotEmail('');
      }, 2000);
    } else {
      setResetError(res.error || 'No se pudo enviar el correo de recuperación.');
    }
  };

  return (
    <div className={`flex-1 flex flex-col justify-between p-6 overflow-y-auto ${
      config.darkMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-800'
    }`}>
      {/* Top Brand Header */}
      <div className="pt-4 flex flex-col items-center text-center">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-sky-600 to-cyan-500 flex items-center justify-center text-white shadow-lg shadow-sky-500/25 mb-4">
          <Droplet className="w-9 h-9 fill-current" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Water Tank Monitor
        </h1>
        <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-[11px] font-medium text-amber-600 dark:text-amber-400 mt-1.5">
          <Flame className="w-3.5 h-3.5 fill-current" />
          <span>Firebase Auth • bomba-a376b</span>
        </div>
      </div>

      {/* Main Login Card (Material Design 3 Container) */}
      <div className={`my-auto w-full max-w-sm mx-auto p-6 rounded-3xl border transition-all ${
        config.darkMode
          ? 'bg-slate-900/90 border-slate-800 shadow-xl'
          : 'bg-white border-slate-200/90 shadow-xl shadow-slate-200/50'
      }`}>
        <div className="mb-5">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Iniciar Sesión
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Ingresa con tu cuenta de Firebase Authentication
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900 flex items-center gap-2 text-rose-700 dark:text-rose-300 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Email Field */}
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5 ml-1">
              Correo electrónico
            </label>
            <div className={`flex items-center gap-2.5 px-3.5 py-3 rounded-2xl border transition-all focus-within:ring-2 focus-within:ring-sky-500 focus-within:border-sky-500 ${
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
                placeholder="ejemplo@iot-water.com"
                required
                className="w-full bg-transparent text-sm focus:outline-hidden placeholder:text-slate-400"
              />
            </div>
          </div>

          {/* Password Field */}
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5 ml-1">
              Contraseña
            </label>
            <div className={`flex items-center gap-2.5 px-3.5 py-3 rounded-2xl border transition-all focus-within:ring-2 focus-within:ring-sky-500 focus-within:border-sky-500 ${
              config.darkMode
                ? 'bg-slate-950 border-slate-800 text-slate-200'
                : 'bg-slate-50 border-slate-200 text-slate-900'
            }`}>
              <Lock className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError('');
                }}
                placeholder="••••••••"
                required
                className="w-full bg-transparent text-sm focus:outline-hidden placeholder:text-slate-400"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Forgot Password Link */}
          <div className="flex justify-end pt-0.5">
            <button
              type="button"
              onClick={() => {
                setForgotModalOpen(true);
                setForgotEmail(email);
                setResetError('');
              }}
              className="text-xs font-medium text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
            >
              ¿Olvidaste tu contraseña?
            </button>
          </div>

          {/* Primary Submit Button */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3.5 rounded-full bg-sky-600 hover:bg-sky-700 active:scale-[0.99] text-white font-medium text-sm shadow-md shadow-sky-600/30 flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-70"
          >
            {isSubmitting ? (
              <>
                <RotateCw className="w-4 h-4 animate-spin" />
                <span>Verificando con Firebase...</span>
              </>
            ) : (
              <>
                <span>Iniciar sesión</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>

          {/* Register Secondary Button */}
          <button
            type="button"
            onClick={() => setCurrentScreen('register')}
            className={`w-full py-3 rounded-full border text-xs font-medium transition-colors cursor-pointer ${
              config.darkMode
                ? 'border-slate-700 bg-slate-800/60 text-slate-200 hover:bg-slate-800'
                : 'border-slate-300 bg-slate-100/80 text-slate-700 hover:bg-slate-200/70'
            }`}
          >
            ¿No tienes cuenta? Crear usuario en Firebase
          </button>
        </form>
      </div>

      {/* Footer Info */}
      <div className="pb-2 text-center text-[11px] text-slate-400">
        Material Design 3 • Firebase Authentication & Realtime Database
      </div>

      {/* Forgot Password Modal */}
      {forgotModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 w-full max-w-sm shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Recuperar contraseña con Firebase
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Firebase Auth enviará un enlace de restablecimiento seguro a tu correo.
            </p>

            {resetError && (
              <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 text-rose-700 dark:text-rose-300 text-xs">
                {resetError}
              </div>
            )}

            {resetSuccess ? (
              <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 text-emerald-700 dark:text-emerald-300 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>¡Enlace enviado a tu bandeja de entrada por Firebase!</span>
              </div>
            ) : (
              <form onSubmit={handleSendReset} className="space-y-3">
                <input
                  type="email"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder="tu@correo.com"
                  required
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm focus:outline-hidden"
                />
                <div className="flex gap-2 justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => setForgotModalOpen(false)}
                    className="px-4 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl text-xs font-medium bg-sky-600 hover:bg-sky-700 text-white shadow-xs cursor-pointer"
                  >
                    Enviar instrucciones
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
