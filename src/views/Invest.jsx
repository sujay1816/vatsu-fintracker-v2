import { useState } from 'react';
import { useApp } from '../store/AppContext.jsx';
import { fmt, getCurrentMonthKey } from '../utils/formatters.js';
import { getMonthlyIncome, getMonthlyExpenses, getInvestmentSuggestions } from '../utils/calculations.js';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import { TrendingUp, Shield, Info, ChevronDown, ChevronUp } from 'lucide-react';

function SuggestionCard({ s, expanded, onToggle }) {
  const riskColors = { 'Very Low': '#10B981', 'Low': '#22D3EE', 'Medium': '#F59E0B', 'High': '#F43F5E' };
  return (
    <div
      className="rounded-xl overflow-hidden"
      style={{ background: 'var(--bg-elevated)', border: `1px solid ${s.color}25` }}
    >
      <div
        className="flex items-center gap-4 p-4 cursor-pointer"
        onClick={onToggle}
        style={{ background: `${s.color}08` }}
      >
        <div
          className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl flex-shrink-0"
          style={{ background: `${s.color}15` }}
        >
          {s.icon}
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <p className="font-display font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>{s.name}</p>
            <span
              className="text-xs px-2 py-0.5 rounded-full font-semibold"
              style={{ background: `${riskColors[s.risk]}15`, color: riskColors[s.risk] }}
            >
              {s.risk} Risk
            </span>
          </div>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{s.vehicle}</p>
        </div>
        <div className="text-right">
          <p className="stat-num font-bold text-base" style={{ color: s.color }}>
            {fmt.currency(s.allocation)}
          </p>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>/month</p>
        </div>
        {expanded ? <ChevronUp size={16} style={{ color: 'var(--text-muted)' }} /> : <ChevronDown size={16} style={{ color: 'var(--text-muted)' }} />}
      </div>
      {expanded && (
        <div className="px-4 pb-4 pt-2 animate-fade-in">
          <p className="text-sm mb-3" style={{ color: 'var(--text-secondary)' }}>
            <strong style={{ color: 'var(--text-primary)' }}>Why this suggestion:</strong> {s.why}
          </p>
          <ProjectionChart allocation={s.allocation} type={s.type} color={s.color} />
        </div>
      )}
    </div>
  );
}

function ProjectionChart({ allocation, type, color }) {
  const rates = { growth: 0.12, safety: 0.07, tax_saving: 0.07, hedge: 0.09, stable: 0.065, retirement: 0.10 };
  const rate = rates[type] || 0.08;
  const years = [1, 2, 3, 5, 7, 10];
  const data = years.map(y => ({
    year: `${y}yr`,
    value: Math.round(allocation * 12 * ((Math.pow(1 + rate / 12, y * 12) - 1) / (rate / 12))),
    invested: allocation * 12 * y,
  }));

  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-widest mb-3" style={{ color: 'var(--text-muted)' }}>
        Projection at {(rate * 100).toFixed(0)}% p.a. CAGR
      </p>
      <ResponsiveContainer width="100%" height={150}>
        <BarChart data={data} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="year" tick={{ fontSize: 10 }} />
          <YAxis tick={{ fontSize: 10 }} tickFormatter={v => fmt.currency(v, true)} />
          <Tooltip formatter={(v, n) => [fmt.currency(v), n === 'value' ? 'Corpus' : 'Invested']} />
          <Bar dataKey="invested" fill="rgba(148,163,184,0.2)" radius={[4,4,0,0]} name="Invested" />
          <Bar dataKey="value" fill={color} fillOpacity={0.8} radius={[4,4,0,0]} name="Corpus" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

const EXPLAINERS = [
  {
    title: 'SIP — Systematic Investment Plan',
    icon: '📈',
    color: '#06B6D4',
    desc: 'Invest a fixed amount monthly in mutual funds. Benefits from rupee cost averaging — you buy more units when markets are low, less when high.',
    tip: 'Start with an index fund (Nifty 50) for simplicity. Aim for 5+ year horizon.',
  },
  {
    title: 'PPF — Public Provident Fund',
    icon: '🏛️',
    color: '#8B5CF6',
    desc: 'Government-backed, tax-free returns (~7.1% p.a.). 15-year lock-in. Up to ₹1.5L investment qualifies for 80C tax deduction.',
    tip: 'Ideal for retirement/long-term goals. Safe and tax-efficient.',
  },
  {
    title: 'Emergency Fund',
    icon: '🛡️',
    color: '#10B981',
    desc: 'Keep 3-6 months of expenses in a liquid, accessible account. This is your financial safety net before any investments.',
    tip: 'Use a high-yield savings account or liquid mutual fund. Never invest emergency funds in equity.',
  },
  {
    title: 'Sovereign Gold Bonds',
    icon: '🥇',
    color: '#F59E0B',
    desc: 'Government-issued bonds with gold price exposure + 2.5% annual interest. Better than physical gold — no storage cost, no making charges.',
    tip: 'Keep gold at 5-10% of total portfolio as an inflation hedge.',
  },
  {
    title: 'NPS — National Pension System',
    icon: '🧓',
    color: '#6366F1',
    desc: 'Market-linked retirement product. Additional ₹50K deduction under 80CCD(1B) beyond 80C limit.',
    tip: 'Suitable for those in 20-30% tax bracket. Low fund management charges.',
  },
];

export default function Invest() {
  const { state } = useApp();
  const [expandedIdx, setExpandedIdx] = useState(null);
  const [expandedExplainer, setExpandedExplainer] = useState(null);
  const currentMonth = getCurrentMonthKey();

  const monthIncome = getMonthlyIncome(state.incomes, currentMonth);
  const monthExpenses = getMonthlyExpenses(state.expenses, currentMonth);
  const surplus = Math.max(0, monthIncome - monthExpenses);
  const suggestions = getInvestmentSuggestions(state);

  const totalSuggested = suggestions.reduce((s, sg) => s + sg.allocation, 0);
  const pieData = suggestions.map(s => ({ name: s.name, value: s.allocation, color: s.color }));

  return (
    <div className="animate-fade-in">
      <div className="mb-6">
        <h1 className="font-display font-bold text-2xl" style={{ color: 'var(--text-primary)' }}>Investment Planner</h1>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>India-focused planning based on your surplus</p>
      </div>

      {/* Surplus Card */}
      <div
        className="rounded-2xl p-5 mb-6"
        style={{ background: 'linear-gradient(135deg, rgba(6,182,212,0.1), rgba(139,92,246,0.08))', border: '1px solid rgba(6,182,212,0.2)' }}
      >
        <div className="grid grid-cols-3 gap-4">
          <div className="text-center">
            <p className="text-xs uppercase tracking-widest mb-1" style={{ color: 'var(--text-muted)' }}>Monthly Income</p>
            <p className="stat-num text-xl font-bold" style={{ color: '#10B981' }}>{fmt.currency(monthIncome, true)}</p>
          </div>
          <div className="text-center">
            <p className="text-xs uppercase tracking-widest mb-1" style={{ color: 'var(--text-muted)' }}>Monthly Expenses</p>
            <p className="stat-num text-xl font-bold" style={{ color: '#F43F5E' }}>{fmt.currency(monthExpenses, true)}</p>
          </div>
          <div className="text-center">
            <p className="text-xs uppercase tracking-widest mb-1" style={{ color: 'var(--text-muted)' }}>Investable Surplus</p>
            <p className="stat-num text-xl font-bold" style={{ color: '#22D3EE' }}>{fmt.currency(surplus, true)}</p>
          </div>
        </div>
      </div>

      {surplus === 0 && monthIncome === 0 ? (
        <div className="card p-10 text-center">
          <div className="text-4xl mb-3">💡</div>
          <h2 className="font-display font-semibold text-lg mb-2" style={{ color: 'var(--text-primary)' }}>Add income to get suggestions</h2>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Set up your income in the Members tab to unlock personalized investment planning</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          {/* Suggestions */}
          <div className="xl:col-span-2 space-y-3">
            <h2 className="font-display font-semibold text-sm uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
              Personalized Suggestions
            </h2>
            {suggestions.length === 0 ? (
              <div className="card p-8 text-center">
                <p className="text-4xl mb-3">😕</p>
                <p className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>Low surplus detected</p>
                <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                  Reduce expenses or increase income to free up investable surplus
                </p>
              </div>
            ) : (
              suggestions.map((s, i) => (
                <SuggestionCard
                  key={i}
                  s={s}
                  expanded={expandedIdx === i}
                  onToggle={() => setExpandedIdx(expandedIdx === i ? null : i)}
                />
              ))
            )}
          </div>

          {/* Allocation Pie + Explainers */}
          <div className="space-y-5">
            {/* Allocation chart */}
            {suggestions.length > 0 && (
              <div className="card p-5">
                <h3 className="font-display font-semibold text-sm mb-4" style={{ color: 'var(--text-primary)' }}>
                  Suggested Allocation
                </h3>
                <div className="flex justify-center mb-4">
                  <ResponsiveContainer width={160} height={160}>
                    <PieChart>
                      <Pie data={pieData} cx="50%" cy="50%" innerRadius={45} outerRadius={70} paddingAngle={3} dataKey="value">
                        {pieData.map((e, i) => <Cell key={i} fill={e.color} />)}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-2">
                  {suggestions.map((s, i) => (
                    <div key={i} className="flex items-center gap-2 text-xs">
                      <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: s.color }} />
                      <span className="flex-1 truncate" style={{ color: 'var(--text-secondary)' }}>{s.name}</span>
                      <span className="stat-num font-semibold" style={{ color: 'var(--text-primary)' }}>
                        {fmt.currency(s.allocation, true)}
                      </span>
                    </div>
                  ))}
                  <div className="border-t pt-2 flex justify-between text-xs font-bold" style={{ borderColor: 'var(--border)' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Total suggested</span>
                    <span className="stat-num" style={{ color: '#22D3EE' }}>{fmt.currency(totalSuggested, true)}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Learn more */}
            <div className="card p-4">
              <h3 className="font-display font-semibold text-sm mb-3" style={{ color: 'var(--text-primary)' }}>
                📚 Investment Glossary
              </h3>
              <div className="space-y-2">
                {EXPLAINERS.map((e, i) => (
                  <div key={i}>
                    <button
                      className="w-full text-left p-3 rounded-lg transition-colors"
                      style={{ background: expandedExplainer === i ? `${e.color}10` : 'rgba(255,255,255,0.03)' }}
                      onClick={() => setExpandedExplainer(expandedExplainer === i ? null : i)}
                    >
                      <div className="flex items-center gap-2 mb-0.5">
                        <span>{e.icon}</span>
                        <span className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>{e.title}</span>
                        <span className="ml-auto text-xs" style={{ color: 'var(--text-muted)' }}>
                          {expandedExplainer === i ? '▲' : '▼'}
                        </span>
                      </div>
                    </button>
                    {expandedExplainer === i && (
                      <div className="px-3 pb-3 animate-fade-in">
                        <p className="text-xs mb-2" style={{ color: 'var(--text-secondary)' }}>{e.desc}</p>
                        <p className="text-xs p-2 rounded-lg" style={{ background: `${e.color}10`, color: e.color }}>
                          💡 {e.tip}
                        </p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
