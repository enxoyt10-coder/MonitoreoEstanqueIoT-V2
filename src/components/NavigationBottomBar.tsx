import React from 'react';
import {
  LayoutDashboard,
  Power,
  Bell,
  History,
  Settings,
  User,
} from 'lucide-react';
import { useTank } from '../context/TankContext';
import { ScreenType } from '../types';

export const NavigationBottomBar: React.FC = () => {
  const { currentScreen, setCurrentScreen, alerts, config } = useTank();

  const unreadAlertsCount = alerts.filter(a => !a.read).length;

  // Don't show bottom bar on Splash, Login, or Register
  if (currentScreen === 'splash' || currentScreen === 'login' || currentScreen === 'register') {
    return null;
  }

  const navItems: { id: ScreenType; label: string; icon: React.FC<{ className?: string }>; badge?: number }[] = [
    {
      id: 'dashboard',
      label: 'Estanque',
      icon: LayoutDashboard,
    },
    {
      id: 'pump_control',
      label: 'Bomba',
      icon: Power,
    },
    {
      id: 'alerts',
      label: 'Alertas',
      icon: Bell,
      badge: unreadAlertsCount,
    },
    {
      id: 'history',
      label: 'Historial',
      icon: History,
    },
    {
      id: 'settings',
      label: 'Ajustes',
      icon: Settings,
    },
  ];

  return (
    <nav
      className={`border-t px-2 py-1.5 flex items-center justify-around z-20 select-none transition-colors ${
        config.darkMode
          ? 'bg-slate-900/95 border-slate-800 text-slate-400'
          : 'bg-white/95 border-slate-200/80 text-slate-600 backdrop-blur-md shadow-xs'
      }`}
    >
      {navItems.map((item) => {
        const isActive = currentScreen === item.id;
        const IconComponent = item.icon;

        return (
          <button
            key={item.id}
            onClick={() => setCurrentScreen(item.id)}
            className={`flex flex-col items-center justify-center flex-1 py-1 group cursor-pointer transition-transform active:scale-95`}
          >
            {/* MD3 Active Indicator Pill */}
            <div
              className={`relative px-4 py-1 rounded-full transition-all duration-200 flex items-center justify-center ${
                isActive
                  ? config.darkMode
                    ? 'bg-sky-950 text-sky-300 ring-1 ring-sky-800/60'
                    : 'bg-sky-100 text-sky-700'
                  : 'text-slate-500 group-hover:text-slate-800 dark:group-hover:text-slate-200'
              }`}
            >
              <IconComponent className={`w-5 h-5 ${isActive ? 'stroke-[2.5px]' : 'stroke-2'}`} />

              {/* Badge if alerts */}
              {item.badge !== undefined && item.badge > 0 && (
                <span className="absolute -top-1 -right-1 px-1.5 min-w-[18px] h-[18px] rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center shadow-xs">
                  {item.badge > 9 ? '9+' : item.badge}
                </span>
              )}
            </div>

            {/* Label */}
            <span
              className={`text-[11px] mt-0.5 tracking-tight font-medium ${
                isActive
                  ? 'text-sky-600 dark:text-sky-400 font-semibold'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {item.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
};
