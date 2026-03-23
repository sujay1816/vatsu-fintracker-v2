import { useApp } from '../../store/AppContext.jsx';
import { getLevelInfo } from '../../utils/formatters.js';
import { Zap, Flame } from 'lucide-react';

const TAB_TITLES = {
  dashboard: 'Dashboard',
  expenses: 'Expenses',
  insights: 'Insights',
  invest: 'Invest',
  goals: 'Goals',
  auditor: 'Auditor',
  members: 'Members',
  budgets: 'Budgets',
  settings: 'Settings',
};

export default function MobileHeader({ activeTab }) {
  const { state } = useApp();
  const levelInfo = getLevelInfo(state.xp || 0);

  return (
    <header
      className="fixed top-0 left-0 right-0 z-40 flex items-center justify-between px-4"
      style={{
        background: 'rgba(12,17,32,0.95)',
        backdropFilter: 'blur(20px)',
        borderBottom: '1px solid var(--border)',
        height: '56px',
        paddingTop: 'env(safe-area-inset-top)',
      }}
    >
      {/* Logo */}
      <div className="flex items-center gap-2">
        <div
          className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold"
          style={{ background: 'linear-gradient(135deg, #0891B2, #8B5CF6)', color: 'white' }}
        >
          ₹
        </div>
        <div>
          <span className="font-display font-bold text-sm" style={{ color: 'var(--text-primary)' }}>
            FinTrack
          </span>
        </div>
      </div>

      {/* Page Title */}
      <span className="font-display font-semibold text-sm absolute left-1/2 -translate-x-1/2" style={{ color: 'var(--text-primary)' }}>
        {TAB_TITLES[activeTab] || 'FinTrack'}
      </span>

      {/* XP + Streak */}
      <div className="flex items-center gap-2">
        {state.logStreak > 0 && (
          <div className="flex items-center gap-1 px-2 py-1 rounded-full" style={{ background: 'rgba(245,158,11,0.12)' }}>
            <Flame size={11} style={{ color: '#F59E0B' }} />
            <span className="text-xs font-bold" style={{ color: '#FCD34D' }}>{state.logStreak}</span>
          </div>
        )}
        <div className="flex items-center gap-1 px-2 py-1 rounded-full" style={{ background: `${levelInfo.color}15` }}>
          <Zap size={11} style={{ color: levelInfo.color }} />
          <span className="text-xs font-bold" style={{ color: levelInfo.color }}>Lv.{levelInfo.level}</span>
        </div>
      </div>
    </header>
  );
}
