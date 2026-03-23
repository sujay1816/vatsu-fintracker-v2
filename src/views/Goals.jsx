import { useState } from 'react';
import { useApp } from '../store/AppContext.jsx';
import { Modal, Input, Select, Button, ProgressRing, EmptyState, Badge } from '../components/UI/index.jsx';
import { fmt, generateId } from '../utils/formatters.js';
import { getGoalStatus } from '../utils/calculations.js';
import { getMonthlyIncome, getMonthlyExpenses } from '../utils/calculations.js';
import { getCurrentMonthKey } from '../utils/formatters.js';
import { Plus, Trash2, Edit2, PlusCircle, Target, AlertTriangle, CheckCircle } from 'lucide-react';
import { differenceInDays, parseISO, format, addMonths } from 'date-fns';

const GOAL_TYPES = [
  { value: 'emergency', label: '🛡️ Emergency Fund', icon: '🛡️' },
  { value: 'vacation', label: '✈️ Vacation', icon: '✈️' },
  { value: 'gadget', label: '📱 Gadget', icon: '📱' },
  { value: 'vehicle', label: '🚗 Vehicle', icon: '🚗' },
  { value: 'education', label: '🎓 Education', icon: '🎓' },
  { value: 'wedding', label: '💒 Wedding', icon: '💒' },
  { value: 'home', label: '🏠 Home Down Payment', icon: '🏠' },
  { value: 'retirement', label: '🧓 Retirement', icon: '🧓' },
  { value: 'custom', label: '⭐ Custom', icon: '⭐' },
];

function GoalForm({ goal, onSave, onClose }) {
  const minDate = format(addMonths(new Date(), 1), 'yyyy-MM-dd');
  const [form, setForm] = useState({
    name: goal?.name || '',
    type: goal?.type || 'custom',
    targetAmount: goal?.targetAmount || '',
    deadline: goal?.deadline || '',
    monthlyContribution: goal?.monthlyContribution || '',
    icon: goal?.icon || '🎯',
  });

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const typeInfo = GOAL_TYPES.find(t => t.value === form.type);

  const handleTypeChange = (type) => {
    const info = GOAL_TYPES.find(t => t.value === type);
    set('type', type);
    if (info) set('icon', info.icon);
  };

  const handleSubmit = () => {
    if (!form.name || !form.targetAmount || !form.deadline) return;
    onSave({
      ...form,
      targetAmount: Number(form.targetAmount),
      monthlyContribution: Number(form.monthlyContribution) || 0,
      icon: typeInfo?.icon || '🎯',
    });
    onClose();
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <Select
          label="Goal Type"
          value={form.type}
          onChange={e => handleTypeChange(e.target.value)}
          options={GOAL_TYPES.map(t => ({ value: t.value, label: t.label }))}
        />
        <Input
          label="Goal Name"
          placeholder="e.g. Goa Vacation"
          value={form.name}
          onChange={e => set('name', e.target.value)}
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Input
          label="Target Amount (₹)"
          type="number"
          min="1"
          placeholder="e.g. 100000"
          value={form.targetAmount}
          onChange={e => set('targetAmount', e.target.value)}
        />
        <Input
          label="Deadline"
          type="date"
          min={minDate}
          value={form.deadline}
          onChange={e => set('deadline', e.target.value)}
        />
      </div>
      <Input
        label="Monthly Contribution (₹)"
        type="number"
        min="0"
        placeholder="How much can you save/month?"
        value={form.monthlyContribution}
        onChange={e => set('monthlyContribution', e.target.value)}
      />
      {form.targetAmount && form.deadline && form.monthlyContribution && (
        <div
          className="p-3 rounded-xl text-sm"
          style={{ background: 'rgba(6,182,212,0.08)', border: '1px solid rgba(6,182,212,0.2)' }}
        >
          {(() => {
            const months = Math.ceil(form.targetAmount / form.monthlyContribution);
            const completionDate = addMonths(new Date(), months);
            const deadlineDate = parseISO(form.deadline);
            const onTrack = completionDate <= deadlineDate;
            return (
              <p style={{ color: onTrack ? '#22D3EE' : '#FCD34D' }}>
                {onTrack
                  ? `✅ On track! At ${fmt.currency(form.monthlyContribution)}/mo, you'll reach this goal in ~${months} months.`
                  : `⚠️ At ${fmt.currency(form.monthlyContribution)}/mo, you'll need ~${months} months, but deadline is in ${differenceInDays(deadlineDate, new Date())} days. Consider increasing contributions.`}
              </p>
            );
          })()}
        </div>
      )}
      <div className="flex gap-3 pt-2">
        <Button onClick={handleSubmit} className="flex-1">
          {goal ? 'Save Changes' : '+ Create Goal'}
        </Button>
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
      </div>
    </div>
  );
}

function AddFundsModal({ goal, onAdd, onClose }) {
  const [amount, setAmount] = useState('');
  return (
    <div className="space-y-4">
      <div
        className="p-4 rounded-xl text-center"
        style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
      >
        <div className="text-3xl mb-2">{goal.icon || '🎯'}</div>
        <p className="font-semibold" style={{ color: 'var(--text-primary)' }}>{goal.name}</p>
        <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
          {fmt.currency(goal.currentAmount)} / {fmt.currency(goal.targetAmount)}
        </p>
      </div>
      <Input
        label="Amount to Add (₹)"
        type="number"
        min="1"
        max={goal.targetAmount - goal.currentAmount}
        placeholder={`Max: ${fmt.currency(goal.targetAmount - goal.currentAmount)}`}
        value={amount}
        onChange={e => setAmount(e.target.value)}
      />
      <div className="flex gap-3 pt-2">
        <Button
          onClick={() => { if (amount > 0) { onAdd(Number(amount)); onClose(); } }}
          className="flex-1"
        >
          Add ₹{amount || '0'} to Goal
        </Button>
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
      </div>
    </div>
  );
}

export default function Goals() {
  const { state, addGoal, updateGoal, deleteGoal, addToGoal } = useApp();
  const [showAdd, setShowAdd] = useState(false);
  const [editGoal, setEditGoal] = useState(null);
  const [addFundsGoal, setAddFundsGoal] = useState(null);

  const currentMonth = getCurrentMonthKey();
  const monthIncome = getMonthlyIncome(state.incomes, currentMonth);
  const monthExpenses = getMonthlyExpenses(state.expenses, currentMonth);
  const surplus = Math.max(0, monthIncome - monthExpenses);

  // Suggest emergency fund if not set
  const hasEmergencyGoal = state.goals.some(g => g.type === 'emergency');

  const activeGoals = state.goals.filter(g => !g.completed);
  const completedGoals = state.goals.filter(g => g.completed);

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-display font-bold text-2xl" style={{ color: 'var(--text-primary)' }}>Goals</h1>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            {activeGoals.length} active · {completedGoals.length} completed
          </p>
        </div>
        <Button onClick={() => { setEditGoal(null); setShowAdd(true); }}>
          <Plus size={15} /> New Goal
        </Button>
      </div>

      {/* Emergency Fund Suggestion */}
      {!hasEmergencyGoal && (
        <div
          className="p-4 rounded-xl mb-6 flex items-center gap-4"
          style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.25)' }}
        >
          <span className="text-2xl">🛡️</span>
          <div className="flex-1">
            <p className="font-semibold text-sm" style={{ color: '#34D399' }}>Start with an Emergency Fund</p>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              Financial experts recommend keeping 3-6 months of expenses ({monthExpenses > 0 ? fmt.currency(monthExpenses * 6) : 'N/A'}) as an emergency buffer.
            </p>
          </div>
          <Button size="sm" onClick={() => {
            setEditGoal(null);
            setShowAdd(true);
          }}>Create</Button>
        </div>
      )}

      {/* Surplus Allocation Hint */}
      {surplus > 0 && activeGoals.length > 0 && (
        <div
          className="p-4 rounded-xl mb-6"
          style={{ background: 'rgba(6,182,212,0.06)', border: '1px solid rgba(6,182,212,0.15)' }}
        >
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            💡 You have <strong style={{ color: '#22D3EE' }}>{fmt.currency(surplus)}</strong> surplus this month.
            {activeGoals.length > 0 && ` Distribute it across your ${activeGoals.length} active goal${activeGoals.length > 1 ? 's' : ''}.`}
          </p>
        </div>
      )}

      {/* Active Goals */}
      {activeGoals.length === 0 && completedGoals.length === 0 ? (
        <EmptyState
          icon="🎯"
          title="No goals yet"
          desc="Create financial goals — from emergency funds to vacations — and track your progress"
          action={<Button onClick={() => setShowAdd(true)}>+ Create First Goal</Button>}
        />
      ) : (
        <div className="space-y-4">
          {activeGoals.map(g => {
            const status = getGoalStatus(g);
            const ringColor = status.onTrack ? '#10B981' : status.daysLeft < 30 ? '#F43F5E' : '#F59E0B';

            return (
              <div key={g.id} className="card p-5">
                <div className="flex items-start gap-5">
                  {/* Progress Ring */}
                  <ProgressRing pct={status.pct} size={80} stroke={7} color={ringColor}>
                    <div className="text-center">
                      <p className="text-xs font-bold stat-num" style={{ color: ringColor }}>
                        {status.pct.toFixed(0)}%
                      </p>
                    </div>
                  </ProgressRing>

                  {/* Info */}
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-lg">{g.icon || '🎯'}</span>
                      <h3 className="font-display font-semibold text-base" style={{ color: 'var(--text-primary)' }}>
                        {g.name}
                      </h3>
                      <span
                        className="text-xs px-2 py-0.5 rounded-full font-semibold"
                        style={{
                          background: status.onTrack ? 'rgba(16,185,129,0.12)' : 'rgba(245,158,11,0.12)',
                          color: status.onTrack ? '#34D399' : '#FCD34D',
                        }}
                      >
                        {status.onTrack ? '✅ On Track' : '⚠️ Behind'}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3 mb-3">
                      {[
                        { label: 'Saved', val: fmt.currency(g.currentAmount, true), color: '#22D3EE' },
                        { label: 'Target', val: fmt.currency(g.targetAmount, true), color: 'var(--text-primary)' },
                        { label: 'Remaining', val: fmt.currency(g.targetAmount - g.currentAmount, true), color: '#F59E0B' },
                        { label: 'Deadline', val: fmt.relative(status.daysLeft), color: status.daysLeft < 30 ? '#F43F5E' : 'var(--text-secondary)' },
                      ].map((item, i) => (
                        <div key={i}>
                          <p className="text-xs uppercase tracking-widest mb-0.5" style={{ color: 'var(--text-muted)' }}>{item.label}</p>
                          <p className="stat-num text-sm font-bold" style={{ color: item.color }}>{item.val}</p>
                        </div>
                      ))}
                    </div>

                    {/* Progress bar */}
                    <div className="progress-bar mb-2" style={{ height: '8px' }}>
                      <div
                        className="progress-fill"
                        style={{ width: `${status.pct}%`, background: `linear-gradient(90deg, ${ringColor}80, ${ringColor})` }}
                      />
                    </div>

                    {/* Monthly need */}
                    {status.monthsLeft > 0 && (
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        Need {fmt.currency(status.needed)}/month for {status.monthsLeft} months
                        {g.monthlyContribution > 0 && ` · Contributing ${fmt.currency(g.monthlyContribution)}/month`}
                      </p>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex flex-col gap-2 flex-shrink-0">
                    <Button size="sm" onClick={() => setAddFundsGoal(g)}>
                      <PlusCircle size={13} /> Add Funds
                    </Button>
                    <div className="flex gap-1">
                      <button className="btn btn-secondary btn-xs p-1.5" onClick={() => { setEditGoal(g); setShowAdd(true); }}>
                        <Edit2 size={12} />
                      </button>
                      <button className="btn btn-danger btn-xs p-1.5" onClick={() => deleteGoal(g.id)}>
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

          {/* Completed Goals */}
          {completedGoals.length > 0 && (
            <div className="mt-6">
              <h2 className="font-display font-semibold text-sm uppercase tracking-widest mb-3" style={{ color: 'var(--text-muted)' }}>
                🏆 Completed
              </h2>
              {completedGoals.map(g => (
                <div key={g.id} className="card p-4 flex items-center gap-4 opacity-70">
                  <CheckCircle size={20} style={{ color: '#10B981' }} />
                  <div className="flex-1">
                    <p className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>{g.icon} {g.name}</p>
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      Saved {fmt.currency(g.targetAmount)} 🎉
                    </p>
                  </div>
                  <button className="btn btn-danger btn-xs" onClick={() => deleteGoal(g.id)}>
                    <Trash2 size={11} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <Modal open={showAdd} onClose={() => { setShowAdd(false); setEditGoal(null); }} title={editGoal ? 'Edit Goal' : 'New Goal'} size="lg">
        <GoalForm
          goal={editGoal}
          onSave={editGoal ? (d) => updateGoal({ ...editGoal, ...d }) : addGoal}
          onClose={() => { setShowAdd(false); setEditGoal(null); }}
        />
      </Modal>

      <Modal open={!!addFundsGoal} onClose={() => setAddFundsGoal(null)} title="Add Funds to Goal">
        {addFundsGoal && (
          <AddFundsModal
            goal={addFundsGoal}
            onAdd={(amt) => addToGoal(addFundsGoal.id, amt)}
            onClose={() => setAddFundsGoal(null)}
          />
        )}
      </Modal>
    </div>
  );
}
