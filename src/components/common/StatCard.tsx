import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: string;
  icon: LucideIcon;
  gradient: 'purple' | 'green' | 'amber' | 'red';
  subValue?: string;
  subValueColor?: 'gain' | 'loss' | 'muted';
}

export function StatCard({ label, value, icon: Icon, gradient, subValue, subValueColor = 'muted' }: StatCardProps) {
  const subColors = {
    gain: 'text-gain',
    loss: 'text-loss',
    muted: 'text-text-muted',
  };

  return (
    <div className={`glass-card p-4 stat-gradient-${gradient}`}>
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <p className="text-xs font-medium text-text-muted uppercase tracking-wider">
            {label}
          </p>
          <p className="mt-1.5 text-lg font-bold text-text-primary truncate">
            {value}
          </p>
          {subValue && (
            <p className={`mt-0.5 text-xs font-medium ${subColors[subValueColor]}`}>
              {subValue}
            </p>
          )}
        </div>
        <div className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl stat-gradient-${gradient}`}>
          <Icon className="h-5 w-5 text-text-secondary" />
        </div>
      </div>
    </div>
  );
}
