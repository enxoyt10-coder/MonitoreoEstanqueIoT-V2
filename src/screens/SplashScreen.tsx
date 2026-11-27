import React, { useEffect, useState } from 'react';
import { Droplet, Waves, Sparkles, ArrowRight } from 'lucide-react';
import { useTank } from '../context/TankContext';

export const SplashScreen: React.FC = () => {
  const { setCurrentScreen } = useTank();
  const [progress, setProgress] = useState(15);

  useEffect(() => {
    const timer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(timer);
          return 100;
        }
        return prev + 15;
      });
    }, 280);

    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (progress >= 100) {
      const redirectTimer = setTimeout(() => {
        setCurrentScreen('dashboard');
      }, 400);
      return () => clearTimeout(redirectTimer);
    }
  }, [progress, setCurrentScreen]);

  const handleSkip = () => {
    setCurrentScreen('dashboard');
  };

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-between p-8 overflow-hidden bg-gradient-to-b from-sky-600 via-sky-700 to-sky-900 text-white select-none">
      {/* Decorative background ripples and water pond illustration */}
      <div className="absolute inset-0 pointer-events-none opacity-20">
        <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-cyan-400 blur-3xl" />
        <div className="absolute top-1/2 -right-24 w-80 h-80 rounded-full bg-blue-400 blur-2xl" />
        <div className="absolute -bottom-20 left-10 w-96 h-96 rounded-full bg-teal-400 blur-3xl" />
      </div>

      {/* Subtle floating wave illustration at bottom */}
      <div className="absolute bottom-0 left-0 right-0 h-48 pointer-events-none opacity-30">
        <svg viewBox="0 0 1440 320" className="w-full h-full object-cover">
          <path
            fill="#ffffff"
            fillOpacity="0.4"
            d="M0,192L48,197.3C96,203,192,213,288,192C384,171,480,117,576,112C672,107,768,149,864,170.7C960,192,1056,192,1152,176C1248,160,1344,128,1392,112L1440,96L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"
          />
        </svg>
      </div>

      {/* Top tag */}
      <div className="z-10 pt-4 flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-xs font-medium text-sky-100 border border-white/20">
        <Sparkles className="w-3.5 h-3.5 text-sky-200" />
        <span>Sistema IoT ESP32 v2.4</span>
      </div>

      {/* Center Branding & Logo */}
      <div className="z-10 flex flex-col items-center text-center my-auto">
        {/* Animated Drop Logo Container */}
        <div className="relative mb-6">
          <div className="w-28 h-28 rounded-full bg-white/15 backdrop-blur-md flex items-center justify-center ring-4 ring-white/20 animate-pulse">
            <div className="w-20 h-20 rounded-full bg-white flex items-center justify-center shadow-2xl shadow-sky-950/40 transform transition-transform hover:scale-105">
              <Droplet className="w-12 h-12 text-sky-600 fill-sky-500 animate-bounce" />
            </div>
          </div>
          {/* Wave ring around drop */}
          <div className="absolute -inset-2 rounded-full border border-sky-300/40 animate-ping pointer-events-none" />
        </div>

        <h1 className="text-3xl font-extrabold tracking-tight text-white mb-2 drop-shadow-sm font-sans">
          Water Tank Monitor
        </h1>
        <p className="text-sm text-sky-100/90 max-w-xs font-normal leading-relaxed">
          Monitoreo ultrasónico del nivel de estanque y protección anti-marcha en seco
        </p>
      </div>

      {/* Bottom Loading Progress & Skip */}
      <div className="z-10 w-full max-w-xs flex flex-col items-center gap-4 pb-4">
        {/* Material Design 3 Linear Progress Bar */}
        <div className="w-full space-y-1.5">
          <div className="flex justify-between text-xs text-sky-200 font-medium">
            <span>Iniciando enlace ESP32...</span>
            <span className="font-mono">{progress}%</span>
          </div>
          <div className="w-full h-1.5 bg-white/20 rounded-full overflow-hidden">
            <div
              className="h-full bg-white rounded-full transition-all duration-300 ease-out shadow-xs shadow-white"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Skip button */}
        <button
          onClick={handleSkip}
          className="mt-2 flex items-center gap-1.5 text-xs font-medium text-sky-100 hover:text-white px-4 py-2 rounded-full hover:bg-white/10 transition-colors cursor-pointer"
        >
          <span>Omitir introducción</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
