import { cn } from '../../utils/cn';
import { TrendingUp, TrendingDown } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  color?: 'emerald' | 'blue' | 'amber' | 'red' | 'purple';
}

const colorClasses = {
  emerald: {
    bg: 'bg-gradient-to-br from-emerald-500 to-teal-600',
    light: 'bg-emerald-50',
    text: 'text-emerald-600',
  },
  blue: {
    bg: 'bg-gradient-to-br from-blue-500 to-indigo-600',
    light: 'bg-blue-50',
    text: 'text-blue-600',
  },
  amber: {
    bg: 'bg-gradient-to-br from-amber-500 to-orange-600',
    light: 'bg-amber-50',
    text: 'text-amber-600',
  },
  red: {
    bg: 'bg-gradient-to-br from-red-500 to-rose-600',
    light: 'bg-red-50',
    text: 'text-red-600',
  },
  purple: {
    bg: 'bg-gradient-to-br from-purple-500 to-violet-600',
    light: 'bg-purple-50',
    text: 'text-purple-600',
  },
};

export function StatCard({ title, value, subtitle, icon, trend, color = 'emerald' }: StatCardProps) {
  const colors = colorClasses[color];

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="mt-2 text-3xl font-bold text-slate-800">{value}</p>
          {subtitle && (
            <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
          )}
          {trend && (
            <div className="mt-2 flex items-center gap-1">
              {trend.isPositive ? (
                <TrendingUp size={16} className="text-emerald-500" />
              ) : (
                <TrendingDown size={16} className="text-red-500" />
              )}
              <span
                className={cn(
                  'text-sm font-medium',
                  trend.isPositive ? 'text-emerald-600' : 'text-red-600'
                )}
              >
                {trend.isPositive ? '+' : ''}{trend.value}%
              </span>
              <span className="text-sm text-slate-400">vs hier</span>
            </div>
          )}
        </div>
        <div className={cn('p-3 rounded-xl', colors.bg, 'text-white')}>
          {icon}
        </div>
      </div>
    </div>
  );
}
