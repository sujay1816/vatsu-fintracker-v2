import { useState } from 'react';
import { useApp } from '../store/AppContext.jsx';
import { Modal, Input, Select, Button, EmptyState, StatCard } from '../components/UI/index.jsx';
import { fmt, getCurrentMonthKey, getLast6Months, getMonthKey } from '../utils/formatters.js';
import { getMemberMonthlyIncome, getMemberMonthlyExpenses, getTotalMonthlyIncome, getTotalMonthlyExpenses } from '../utils/calculations.js';
import { MEMBER_COLORS } from '../store/storage.js';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Plus, Edit2, Trash2, User, TrendingUp, DollarSign } from 'lucide-react';
import { format, parseISO } from 'date-fns';

const EMOJIS = ['👤', '👦', '👧', '👩', '👨', '🧒', '👴', '👵', '🧑', '🧔', '👮', '🧑‍💼'];

function MemberForm({ member, onSave, onClose }) {
  const [form, setForm] = useState({
    name: member?.name || '',
    emoji: member?.emoji || '👤',
    color: member?.color || MEMBER_COLORS[0],
  });
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  return (
    <div className="space-y-4">
      <Input
        label="Name"
        placeholder="e.g. Priya, Dad, Mom"
        value={form.name}
        onChange={e => set('name', e.target.value)}
      />
      <div>
        <label className="form-label">Avatar</label>
        <div className="flex flex-wrap gap-2 mt-1">
          {EMOJIS.map(e => (
            <button
              key={e}
              onClick={() => set('emoji', e)}
              className="w-10 h-10 rounded-lg text-xl transition-all"
              style={{
                background: form.emoji === e ? 'rgba(6,182,212,0.2)' : 'rgba(255,255,255,0.05)',
                border: form.emoji === e ? '1px solid rgba(6,182,212,0.5)' : '1px solid var(--border)',
                transform: form.emoji === e ? 'scale(1.1)' : 'scale(1)',
              }}
            >
              {e}
            </button>
          ))}
        </div>
      </div>
      <div>
        <label className="form-label">Color</label>
        <div className="flex flex-wrap gap-2 mt-1">
          {MEMBER_COLORS.map(c => (
            <button
              key={c}
              onClick={() => set('color', c)}
              className="w-8 h-8 rounded-full transition-all"
              style={{
                background: c,
                outline: form.color === c ? `3px solid ${c}40` : 'none',
                outlineOffset: '2px',
                transform: form.color === c ? 'scale(1.15)' : 'scale(1)',
              }}
            />
          ))}
        </div>
      </div>
      <div className="flex gap-3 pt-2">
        <Button
          onClick={() => { if (form.name.trim()) { onSave(form); onClose(); } }}
          className="flex-1"
        >
          {member ? 'Save Changes' : '+ Add Member'}
        </Button>
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
      </div>
    </div>
  );
}

function IncomeForm({ member, currentMonth, onSave, onClose, existingIncome }) {
  const [form, setForm] = useState({
    amount: existingIncome?.amount || '',
    source: existingIncome?.source || 'Salary',
    month: currentMonth,
  });

  const SOURCES = ['Salary', 'Freelance', 'Business', 'Investment Returns', 'Rental', 'Pension', 'Other'];

  return (
    <div className="space-y-4">
      <div
        className="p-4 rounded-xl text-center"
        style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
      >
        <div className="text-3xl mb-1">{member.emoji}</div>
        <p className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>{member.name}</p>
      </div>
      <Input
        label="Monthly Income (₹)"
        type="number"
        min="0"
        placeholder="0"
        value={form.amount}
        onChange={e => setForm(f => ({ ...f, amount: e.target.value }))}
      />
      <Select
        label="Source"
        value={form.source}
        onChange={e => setForm(f => ({ ...f, source: e.target.value }))}
        options={SOURCES.map(s => ({ value: s, label: s }))}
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
            if (form.amount > 0) {
              onSave({ memberId: member.id, month: form.month, amount: Number(form.amount), source: form.source });
              onClose();
            }
          }}
          className="flex-1"
        >
          Set Income
        </Button>
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
      </div>
    </div>
  );
}

export default function Members() {
  const { state, addMember, updateMember, deleteMember, setIncome } = useApp();
  const [showAdd, setShowAdd] = useState(false);
  const [editMember, setEditMember] = useState(null);
  const [incomeModal, setIncomeModal] = useState(null);
  const currentMonth = getCurrentMonthKey();

  const last6 = getLast6Months();

  const getMemberStats = (m) => {
    const income = getMemberMonthlyIncome(state.incomes, m.id, currentMonth);
    const expenses = getMemberMonthlyExpenses(state.expenses, m.id, currentMonth);
    const savings = income - expenses;
    const savingsRate = income > 0 ? (savings / income) * 100 : 0;
    const totalExpenses = state.expenses.filter(e => e.memberId === m.id).reduce((s, e) => s + e.amount, 0);
    return { income, expenses, savings, savingsRate, totalExpenses };
  };

  // Trend data for comparison
  const trendData = last6.map(m => {
    const [y, mo] = m.split('-');
    const label = new Date(Number(y), Number(mo) - 1).toLocaleString('en', { month: 'short' });
    const entry = { month: label };
    state.members.forEach(mem => {
      entry[mem.name] = getMemberMonthlyExpenses(state.expenses, mem.id, m);
    });
    return entry;
  });

  const totalHouseholdIncome = getTotalMonthlyIncome(state.incomes, currentMonth);
  const totalHouseholdExpenses = getTotalMonthlyExpenses(state.expenses, currentMonth);

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-display font-bold text-2xl" style={{ color: 'var(--text-primary)' }}>Members</h1>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            {state.members.length} member{state.members.length !== 1 ? 's' : ''} · Household tracking
          </p>
        </div>
        <Button onClick={() => { setEditMember(null); setShowAdd(true); }}>
          <Plus size={15} /> Add Member
        </Button>
      </div>

      {/* Household Summary */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <StatCard label="Total Household Income" value={fmt.currency(totalHouseholdIncome, true)} icon="🏠" color="#10B981" />
        <StatCard label="Total Household Expenses" value={fmt.currency(totalHouseholdExpenses, true)} icon="💸" color="#F43F5E" />
        <StatCard
          label="Household Savings"
          value={fmt.currency(totalHouseholdIncome - totalHouseholdExpenses, true)}
          icon="💰"
          color={totalHouseholdIncome >= totalHouseholdExpenses ? '#06B6D4' : '#F43F5E'}
        />
      </div>

      {/* Member Cards */}
      {state.members.length === 0 ? (
        <EmptyState
          icon="👥"
          title="No members yet"
          desc="Add family members to track their income and expenses separately"
          action={<Button onClick={() => setShowAdd(true)}>+ Add First Member</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 mb-6">
          {state.members.map(m => {
            const stats = getMemberStats(m);
            const pctOfHousehold = totalHouseholdExpenses > 0
              ? (stats.expenses / totalHouseholdExpenses) * 100 : 0;
            const incomeHistory = state.incomes
              .filter(i => i.memberId === m.id)
              .sort((a, b) => b.month.localeCompare(a.month))
              .slice(0, 3);

            return (
              <div key={m.id} className="card p-5">
                {/* Member Header */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl"
                      style={{ background: m.color + '20', border: `2px solid ${m.color}40` }}
                    >
                      {m.emoji}
                    </div>
                    <div>
                      <h3 className="font-display font-bold text-base" style={{ color: 'var(--text-primary)' }}>
                        {m.name}
                        {m.isMain && <span className="ml-2 text-xs px-2 py-0.5 rounded-full" style={{ background: 'rgba(6,182,212,0.15)', color: '#22D3EE' }}>You</span>}
                      </h3>
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        {pctOfHousehold.toFixed(0)}% of household spending
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button className="btn btn-secondary btn-xs" onClick={() => setIncomeModal(m)}>
                      <DollarSign size={12} /> Income
                    </button>
                    <button className="btn btn-secondary btn-xs p-1.5" onClick={() => { setEditMember(m); setShowAdd(true); }}>
                      <Edit2 size={12} />
                    </button>
                    {!m.isMain && (
                      <button className="btn btn-danger btn-xs p-1.5" onClick={() => deleteMember(m.id)}>
                        <Trash2 size={12} />
                      </button>
                    )}
                  </div>
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-3 gap-3 mb-4">
                  {[
                    { label: 'Income', val: fmt.currency(stats.income, true), color: '#10B981' },
                    { label: 'Expenses', val: fmt.currency(stats.expenses, true), color: '#F43F5E' },
                    { label: 'Savings', val: fmt.currency(stats.savings, true), color: stats.savings >= 0 ? '#22D3EE' : '#F43F5E' },
                  ].map((s, i) => (
                    <div key={i} className="p-3 rounded-xl text-center" style={{ background: 'var(--bg-elevated)' }}>
                      <p className="text-xs uppercase tracking-widest mb-1" style={{ color: 'var(--text-muted)' }}>{s.label}</p>
                      <p className="stat-num text-sm font-bold" style={{ color: s.color }}>{s.val}</p>
                    </div>
                  ))}
                </div>

                {/* Savings Rate Bar */}
                {stats.income > 0 && (
                  <div className="mb-4">
                    <div className="flex justify-between text-xs mb-1.5">
                      <span style={{ color: 'var(--text-muted)' }}>Savings rate</span>
                      <span className="font-semibold" style={{ color: stats.savingsRate >= 20 ? '#10B981' : stats.savingsRate >= 0 ? '#F59E0B' : '#F43F5E' }}>
                        {stats.savingsRate.toFixed(1)}%
                      </span>
                    </div>
                    <div className="progress-bar" style={{ height: '8px' }}>
                      <div
                        className="progress-fill"
                        style={{
                          width: `${Math.min(100, Math.max(0, stats.savingsRate))}%`,
                          background: stats.savingsRate >= 20 ? 'linear-gradient(90deg, #10B981, #34D399)' : stats.savingsRate >= 0 ? 'linear-gradient(90deg, #F59E0B, #FCD34D)' : '#F43F5E',
                        }}
                      />
                    </div>
                  </div>
                )}

                {/* Income History */}
                {incomeHistory.length > 0 && (
                  <div>
                    <p className="text-xs uppercase tracking-widest mb-2" style={{ color: 'var(--text-muted)' }}>Income History</p>
                    <div className="space-y-1">
                      {incomeHistory.map((inc, i) => (
                        <div key={inc.id} className="flex items-center justify-between text-xs py-1 border-b last:border-0" style={{ borderColor: 'rgba(255,255,255,0.04)' }}>
                          <span style={{ color: 'var(--text-secondary)' }}>{inc.month} · {inc.source}</span>
                          <span className="stat-num font-semibold" style={{ color: '#10B981' }}>{fmt.currency(inc.amount, true)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* No income prompt */}
                {stats.income === 0 && (
                  <button
                    className="w-full p-3 rounded-xl border-dashed border text-sm font-medium transition-colors"
                    style={{ borderColor: 'rgba(6,182,212,0.3)', color: '#22D3EE', background: 'rgba(6,182,212,0.04)' }}
                    onClick={() => setIncomeModal(m)}
                  >
                    + Set income for this month
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Comparison Chart */}
      {state.members.length > 1 && (
        <div className="card p-5">
          <h3 className="font-display font-semibold text-sm mb-4" style={{ color: 'var(--text-primary)' }}>
            Member Spending Comparison — Last 6 Months
          </h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={trendData} margin={{ top: 5, right: 5, bottom: 0, left: -20 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 10 }} tickFormatter={v => fmt.currency(v, true)} />
              <Tooltip formatter={v => fmt.currency(v)} />
              {state.members.map(m => (
                <Bar key={m.id} dataKey={m.name} fill={m.color} fillOpacity={0.8} radius={[4, 4, 0, 0]} />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Modals */}
      <Modal open={showAdd} onClose={() => { setShowAdd(false); setEditMember(null); }} title={editMember ? 'Edit Member' : 'Add Member'}>
        <MemberForm
          member={editMember}
          onSave={editMember ? (d) => updateMember({ ...editMember, ...d }) : addMember}
          onClose={() => { setShowAdd(false); setEditMember(null); }}
        />
      </Modal>

      <Modal open={!!incomeModal} onClose={() => setIncomeModal(null)} title="Set Monthly Income">
        {incomeModal && (
          <IncomeForm
            member={incomeModal}
            currentMonth={currentMonth}
            existingIncome={state.incomes.find(i => i.memberId === incomeModal.id && i.month === currentMonth)}
            onSave={setIncome}
            onClose={() => setIncomeModal(null)}
          />
        )}
      </Modal>
    </div>
  );
}
