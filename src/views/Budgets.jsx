import { useState } from 'react';
import { useApp } from '../store/AppContext.jsx';
import { Modal, Input, Select, Button, EmptyState, ProgressRing } from '../components/UI/index.jsx';
import { fmt, getCurrentMonthKey, categoryColor } from '../utils/formatters.js';
import { getBudgetStatus, getMonthlyExpenses, getCategoryExpenses } from '../utils/calculations.js';
import { DEFAULT_CATEGORIES } from '../store/storage.js';
import { Plus, AlertTriangle, CheckCircle, TrendingUp, Trash2 } from 'lucide-react';
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Tooltip } from 'recharts';

function BudgetForm({ budget, onSave, onClose, month, existingCategories }) {
  const allCategories = [...DEFAULT_CATEGORIES].filter(c => !existingCategories.includes(c) || c === budget?.category);
  const [form, setForm] = useState({
    category: budget?.category || allCategories[0] || 'Food',
    limit: budget?.limit || '',
    month: budget?.month || month,
  });

  return (
    <div className="space-y-4">
      <Select
        label="Category"
        value={form.category}
        onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
        options={allCategories.map(c => ({ value: c, label: c }))}
      />
      <Input
        label="Monthly Budget Limit (₹)"
        type="number"
        min="1"
        placeholder="e.g. 10000"
        value={form.limit}
        onChange={e => setForm(f => ({ ...f, limit: e.target.value }))}
      />
      <Input
        label="Month"
        type="month"
        value={form.month}
        onChange={e => setForm(f => ({ ...f, month: e.target.value }))}
      />
      <div className="flex gap-3 pt-2">
        <Button
          onClick={() => {
            if (form.category && form.limit > 0) {
              onSave({ category: form.category, month: form.month, limit: Number(form.limit) });
              onClose();
            }
          }}
          className="flex-1"
        >
          {budget ? 'Save Changes' : '+ Set Budget'}
        </Button>
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
      </div>
    </div>
  );
}

function BudgetHealthCard({ pct, safe, warning, over }) {
  const total = safe + warning + over;
  return (
    <div className="card p-5 flex items-center gap-6">
      <ProgressRing
        pct={total > 0 ? (safe / total) * 100 : 0}
        size={90}
        stroke={8}
        color="#10B981"
      >
        <div className="text-center">
          <p className="stat-num text-lg font-bold" style={{ color: '#10B981' }}>{safe}</p>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>safe</p>
        </div>
      </ProgressRing>
      <div className="flex-1 space-y-2.5">
        {[
          { label: 'Safe', count: safe, color: '#10B981', icon: '✅' },
          { label: 'Warning (>80%)', count: warning, color: '#F59E0B', icon: '⚠️' },
          { label: 'Over Budget', count: over, color: '#F43F5E', icon: '🔴' },
        ].map((s, i) => (
          <div key={i} className="flex items-center gap-3">
            <span className="text-base">{s.icon}</span>
            <span className="text-sm font-semibold flex-1" style={{ color: s.color }}>{s.label}</span>
            <span className="stat-num text-sm font-bold" style={{ color: s.color }}>{s.count}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Budgets() {
  const { state, setBudget, deleteBudget } = useApp();
  const [showAdd, setShowAdd] = useState(false);
  const [editBudget, setEditBudget] = useState(null);
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthKey());

  const budgetStatuses = getBudgetStatus(state.budgets, state.expenses, selectedMonth);
  const existingCats = budgetStatuses.map(b => b.category);
  const totalBudgeted = budgetStatuses.reduce((s, b) => s + b.limit, 0);
  const totalSpent = budgetStatuses.reduce((s, b) => s + b.spent, 0);
  const totalRemaining = Math.max(0, totalBudgeted - totalSpent);

  const safe = budgetStatuses.filter(b => b.status === 'safe').length;
  const warning = budgetStatuses.filter(b => b.status === 'warning').length;
  const over = budgetStatuses.filter(b => b.status === 'over').length;

  // Radar data
  const radarData = budgetStatuses.slice(0, 8).map(b => ({
    category: b.category.slice(0, 6),
    utilization: b.pct,
    fullMark: 120,
  }));

  // Categories with spend but no budget
  const unbudgetedCats = getCategoryExpenses(state.expenses, selectedMonth)
    .filter(c => !existingCats.includes(c.name))
    .map(c => c.name);

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-display font-bold text-2xl" style={{ color: 'var(--text-primary)' }}>Budgets</h1>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            {budgetStatuses.length} categories budgeted this month
          </p>
        </div>
        <div className="flex gap-3">
          <input
            type="month"
            className="form-input text-sm w-36"
            value={selectedMonth}
            onChange={e => setSelectedMonth(e.target.value)}
          />
          <Button onClick={() => { setEditBudget(null); setShowAdd(true); }}>
            <Plus size={15} /> Set Budget
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-4 mb-5">
        {[
          { label: 'Total Budgeted', val: fmt.currency(totalBudgeted, true), color: '#8B5CF6' },
          { label: 'Total Spent', val: fmt.currency(totalSpent, true), color: '#F43F5E' },
          { label: 'Remaining', val: fmt.currency(totalRemaining, true), color: totalRemaining > 0 ? '#10B981' : '#F43F5E' },
        ].map((s, i) => (
          <div key={i} className="card p-4 text-center">
            <p className="text-xs uppercase tracking-widest mb-1.5" style={{ color: 'var(--text-muted)' }}>{s.label}</p>
            <p className="stat-num text-xl font-bold" style={{ color: s.color }}>{s.val}</p>
          </div>
        ))}
      </div>

      {budgetStatuses.length === 0 ? (
        <EmptyState
          icon="📊"
          title="No budgets set"
          desc="Set monthly spending limits per category to track and control your expenses"
          action={<Button onClick={() => setShowAdd(true)}>+ Set First Budget</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
          {/* Budget List */}
          <div className="xl:col-span-2 space-y-3">
            {/* Unbudgeted categories hint */}
            {unbudgetedCats.length > 0 && (
              <div
                className="p-3 rounded-xl text-sm flex items-center gap-3"
                style={{ background: 'rgba(245,158,11,0.07)', border: '1px solid rgba(245,158,11,0.2)' }}
              >
                <span>⚠️</span>
                <span style={{ color: 'var(--text-secondary)' }}>
                  You have spending in <strong style={{ color: '#FCD34D' }}>{unbudgetedCats.slice(0, 3).join(', ')}</strong> with no budget set.
                </span>
                <button
                  className="text-xs font-bold flex-shrink-0"
                  style={{ color: '#FCD34D' }}
                  onClick={() => setShowAdd(true)}
                >
                  Set budgets →
                </button>
              </div>
            )}

            {budgetStatuses.map(b => {
              const statusColors = { safe: '#10B981', warning: '#F59E0B', over: '#F43F5E' };
              const color = statusColors[b.status];

              return (
                <div
                  key={b.id}
                  className="card p-4 transition-all hover:border-white/10"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-9 h-9 rounded-lg flex items-center justify-center text-sm"
                        style={{ background: `${categoryColor(b.category)}15` }}
                      >
                        {getCategoryEmoji(b.category)}
                      </div>
                      <div>
                        <p className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>{b.category}</p>
                        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                          {b.pct.toFixed(0)}% used
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <p className="stat-num text-sm font-bold" style={{ color }}>
                          {fmt.currency(b.spent, true)}
                        </p>
                        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                          of {fmt.currency(b.limit, true)}
                        </p>
                      </div>
                      <div className="flex gap-1">
                        <button
                          className="btn btn-secondary btn-xs p-1.5"
                          onClick={() => { setEditBudget(b); setShowAdd(true); }}
                        >
                          ✏️
                        </button>
                        <button className="btn btn-danger btn-xs p-1.5" onClick={() => deleteBudget(b.id)}>
                          <Trash2 size={11} />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="progress-bar" style={{ height: '8px' }}>
                    <div
                      className="progress-fill"
                      style={{
                        width: `${b.pct}%`,
                        background: b.status === 'over'
                          ? 'linear-gradient(90deg, #F43F5E, #FB7185)'
                          : b.status === 'warning'
                          ? 'linear-gradient(90deg, #F59E0B, #FCD34D)'
                          : `linear-gradient(90deg, ${categoryColor(b.category)}90, ${categoryColor(b.category)})`,
                      }}
                    />
                  </div>

                  {/* Status message */}
                  {b.status === 'over' && (
                    <p className="text-xs mt-2" style={{ color: '#FB7185' }}>
                      ⚠️ Over by {fmt.currency(b.spent - b.limit)}
                    </p>
                  )}
                  {b.status === 'warning' && (
                    <p className="text-xs mt-2" style={{ color: '#FCD34D' }}>
                      ⚡ Only {fmt.currency(b.remaining)} remaining
                    </p>
                  )}
                  {b.status === 'safe' && (
                    <p className="text-xs mt-2" style={{ color: '#34D399' }}>
                      ✅ {fmt.currency(b.remaining)} left to spend
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {/* Right Column */}
          <div className="space-y-5">
            {/* Health Summary */}
            <BudgetHealthCard pct={totalBudgeted > 0 ? (totalSpent / totalBudgeted) * 100 : 0} safe={safe} warning={warning} over={over} />

            {/* Radar Chart */}
            {radarData.length >= 3 && (
              <div className="card p-5">
                <h3 className="font-display font-semibold text-sm mb-4" style={{ color: 'var(--text-primary)' }}>
                  Budget Utilization
                </h3>
                <ResponsiveContainer width="100%" height={200}>
                  <RadarChart data={radarData}>
                    <PolarGrid stroke="rgba(255,255,255,0.08)" />
                    <PolarAngleAxis dataKey="category" tick={{ fontSize: 10, fill: 'var(--text-muted)' }} />
                    <PolarRadiusAxis angle={90} domain={[0, 120]} tick={false} axisLine={false} />
                    <Radar name="Usage %" dataKey="utilization" stroke="#06B6D4" fill="#06B6D4" fillOpacity={0.15} strokeWidth={2} />
                    <Tooltip formatter={v => [`${v.toFixed(0)}%`, 'Used']} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            )}

            {/* Overall budget bar */}
            {totalBudgeted > 0 && (
              <div className="card p-4">
                <h3 className="font-display font-semibold text-sm mb-3" style={{ color: 'var(--text-primary)' }}>
                  Overall Budget
                </h3>
                <div className="flex justify-between text-xs mb-2">
                  <span style={{ color: 'var(--text-muted)' }}>
                    {((totalSpent / totalBudgeted) * 100).toFixed(0)}% used
                  </span>
                  <span style={{ color: 'var(--text-muted)' }}>
                    {fmt.currency(totalSpent, true)} / {fmt.currency(totalBudgeted, true)}
                  </span>
                </div>
                <div className="progress-bar" style={{ height: '10px' }}>
                  <div
                    className="progress-fill"
                    style={{
                      width: `${Math.min(100, (totalSpent / totalBudgeted) * 100)}%`,
                      background: totalSpent > totalBudgeted
                        ? 'linear-gradient(90deg, #F43F5E, #FB7185)'
                        : 'linear-gradient(90deg, #06B6D4, #8B5CF6)',
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <Modal open={showAdd} onClose={() => { setShowAdd(false); setEditBudget(null); }} title={editBudget ? 'Edit Budget' : 'Set Category Budget'}>
        <BudgetForm
          budget={editBudget}
          onSave={(d) => {
            setBudget(d);
            setShowAdd(false);
            setEditBudget(null);
          }}
          onClose={() => { setShowAdd(false); setEditBudget(null); }}
          month={selectedMonth}
          existingCategories={editBudget ? [] : existingCats}
        />
      </Modal>
    </div>
  );
}

function getCategoryEmoji(cat) {
  const map = { food:'🍽️',groceries:'🛒',rent:'🏠',travel:'✈️',fuel:'⛽',shopping:'🛍️',bills:'📋',health:'💊',emi:'🏦',education:'📚',entertainment:'🎬',investments:'📈',miscellaneous:'📦' };
  return map[(cat||'').toLowerCase()] || '💳';
}
