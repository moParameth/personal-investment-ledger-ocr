import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  List,
  PlusCircle,
  TrendingUp,
  Settings,
} from 'lucide-react';

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/ledger', icon: List, label: 'Ledger' },
  { to: '/add', icon: PlusCircle, label: 'Add', isAction: true },
  { to: '/realized-gain', icon: TrendingUp, label: 'Gain' },
  { to: '/settings', icon: Settings, label: 'Settings' },
];

export function BottomNav() {
  const location = useLocation();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-bg-secondary/95 backdrop-blur-xl">
      <div className="mx-auto flex max-w-lg items-center justify-around pb-[env(safe-area-inset-bottom)]">
        {navItems.map((item) => {
          const isActive = item.to === '/'
            ? location.pathname === '/'
            : location.pathname.startsWith(item.to);

          if (item.isAction) {
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className="group relative -mt-5 flex flex-col items-center"
              >
                <div className={`flex h-14 w-14 items-center justify-center rounded-full shadow-lg transition-all duration-200 ${
                  isActive
                    ? 'bg-accent shadow-[0_0_20px_rgba(99,102,241,0.4)] scale-110'
                    : 'bg-accent/90 group-hover:bg-accent group-active:scale-95'
                }`}>
                  <item.icon className="h-6 w-6 text-white" strokeWidth={2} />
                </div>
                <span className={`mt-1 text-[10px] font-semibold ${
                  isActive ? 'text-accent' : 'text-text-muted'
                }`}>
                  {item.label}
                </span>
              </NavLink>
            );
          }

          return (
            <NavLink
              key={item.to}
              to={item.to}
              className="group flex flex-col items-center py-2 px-3"
            >
              <div className={`relative flex h-8 w-8 items-center justify-center rounded-xl transition-all duration-200 ${
                isActive
                  ? 'bg-accent-muted'
                  : 'group-hover:bg-bg-card group-active:scale-90'
              }`}>
                <item.icon
                  className={`h-5 w-5 transition-colors duration-200 ${
                    isActive ? 'text-accent' : 'text-text-muted group-hover:text-text-secondary'
                  }`}
                  strokeWidth={isActive ? 2.5 : 1.8}
                />
                {isActive && (
                  <div className="absolute -bottom-1 h-1 w-1 rounded-full bg-accent animate-pulse-dot" />
                )}
              </div>
              <span className={`mt-0.5 text-[10px] font-medium transition-colors duration-200 ${
                isActive ? 'text-accent' : 'text-text-muted'
              }`}>
                {item.label}
              </span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
