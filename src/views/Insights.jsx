import { useMemo } from 'react';
import { useApp } from '../store/AppContext.jsx';
import { fmt, getCurrentMonthKey, categoryColor, trendColor, getLast6Months, getMonthKey } from '../utils/formatters.js';
import { getMonthlyIncome, getMonthlyExpenses, getCategoryExpenses, getMemberMonthlyExpenses, getPrevMonthKey } from '../utils/calculations.js';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Cell } from 'recharts';
import { TrendingUp, TrendingDown, AlertCircle, CheckCircle, Info } from 'lucide-react';

function InsightCard({ type = 'info', title, value, sub, icon, detail }) {
  const colors = {
    success: { bg: 'rgba(16,185,129,0.08)', border: 'rgba(16,185,129,0.2)', text: '#34D399', Icon: CheckCircle },
    warning: { bg: 'rgba(245,158,11,0.08)', border: 'rgba(245,158,11,0.2)', text: '#FCD34D', Icon: AlertCircle },
    danger: { bg: 'rgba(244,63,94,0.08)', border: 'rgba(244,63,94,0.2)', text: '#FB7185', Icon: AlertCircle },
    info: { bg: 'rgba(6,182,212,0.08)', border: 'rgba(6,182,212,0.2)', text: '#22D3EE', Icon: Info },
    violet: { bg: 'rgba(139,92,246,0.08)', border: 'rgba(139,92,246,0.2)', text: '#A78BFA', Icon: Info },
  };
  const c = colors[type] || colors.info;
  const IconComp = c.Icon;

  return (
    <div
      className="p-4 rounded-xl"
      style={{ background: c.bg, border: `1px solid ${c.border}` }}
    >
      <div className="flex items-start gap-3">
        <div
          className="w-8 h-8 rounded-lg flex items-center justify-center text-lg flex-shrink-0 mt-0.5"
          style={{ background: `${c.text}18` }}
        >
          {icon || <IconComp size={16} style={{ color: c.text }} />}
        </div>
        <div className="flex-1">
          <p className="text-xs font-semibold uppercase tracking-widest mb-1" style={{ color: 'var(--text-muted)' }}>{title}</p>
          {value && <p className="stat-num text-lg font-bold mb-0.5" style={{ color: c.text }}>{value}</p>}
          {sub && <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{sub}</p>}
          {detail && <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>{detail}</p>}
        </div>
      </div>
    </div>
  );
}

export default function Insights() {
  const { state } = useApp();
  const curr = getCurrentMonthKey();
  const prev = getPrevMonthKey(curr);

  const monthIncome = getMonthlyIncome(state.incomes, curr);
  const monthExpenses = getMonthlyExpenses(state.expenses, curr);
  const prevExpenses = getMonthlyExpenses(state.expenses, prev);
  const prevIncome = getMonthlyIncome(state.incomes, prev);
  const surplus = monthIncome - monthExpenses;
  const savingsRate = monthIncome > 0 ? (surplus / monthIncome) * 100 : 0;

  // Category analysis
  const currCats = getCategoryExpenses(state.expenses, curr);
  const prevCats = Object.fromEntries(getCategoryExpenses(state.expenses, prev).map(c => [c.name, c.value]));
  const topCat = currCats[0];
  const topCatPct = monthIncome > 0 && topCat ? (topCat.value / monthIncome) * 100 : 0;

  // Fastest growing category
  const fastestGrowing = useMemo(() => {
    let max = { growth: 0, cat: null, curr: 0, prev: 0 };
    currCats.forEach(c => {
      const p = prevCats[c.name] || 0;
      if (p > 0) {
        const g = ((c.value - p) / p) * 100;
        if (g > max.growth) max = { growth: g, cat: c.name, curr: c.value, prev: p };
      }
    });
    return max;
  }, [currCats, prevCats]);

  // Daily average
  const today = new Date();
  const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  const daysPassed = today.getDate();
  const dailyAvg = daysPassed > 0 ? monthExpenses / daysPassed : 0;
  const projectedMonthly = dailyAvg * daysInMonth;

  // 6-month trend
  const last6 = getLast6Months();
  const monthlyData = last6.map(m => {
    const [y, mo] = m.split('-');
    return {
      month: new Date(Number(y), Number(mo) - 1).toLocaleString('en', { month: 'short' }),
      expenses: getMonthlyExpenses(state.expenses, m),
      income: getMonthlyIncome(state.incomes, m),
    };
  });

  // Spending concentration
  const top3CatTotal = currCats.slice(0, 3).reduce((s, c) => s + c.value, 0);
  const concentrationPct = monthExpenses > 0 ? (top3CatTotal / monthExpenses) * 100 : 0;

  // Member with highest spending
  const memberSpending = state.members.map(m => ({
    name: m.name,
    amount: 0,
    color: m.color,
  })).sort((a, b) => b.amount - a.amount);

  const hasData = state.expenses.length > 0;

  return (
    <div className="animate-fade-in">
      <div className="mb-6">
        <h1 className="font-display font-bold text-2xl" style={{ color: 'var(--text-primary)' }}>Insights</h1>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          AI-style analysis of your financial data
        </p>
      </div>

      {!hasData ? (
        <div className="card p-12 text-center">
          <div className="text-4xl mb-3">📊</div>
          <h2 className="font-display font-semibold text-lg mb-2" style={{ color: 'var(--text-primary)' }}>No data to analyze yet</h2>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Add income and expenses to unlock financial insights</p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Key Insight Grid */}
          <div>
            <h2 className="font-display font-semibold text-sm uppercase tracking-widest mb-3" style={{ color: 'var(--text-muted)' }}>
              This Month
            </h2>
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
              <InsightCard
                type={savingsRate >= 20 ? 'success' : savingsRate >= 0 ? 'warning' : 'danger'}
                icon="💰"
                title="Savings Rate"
                value={`${savingsRate.toFixed(1)}%`}
                sub={savingsRate >= 20 ? 'Great! Above the 20% benchmark' : savingsRate >= 0 ? 'Below 20% target. Room to improve' : 'Spending more than earned!'}
                detail={`Surplus: ${fmt.currency(surplus)} of ${fmt.currency(monthIncome)} income`}
              />
              <InsightCard
                type={monthExpenses <= prevExpenses ? 'success' : 'warning'}
                icon={monthExpenses <= prevExpenses ? '📉' : '📈'}
                title="MoM Change"
                value={prevExpenses > 0 ? `${(((monthExpenses - prevExpenses) / prevExpenses) * 100).toFixed(1)}%` : 'N/A'}
                sub={monthExpenses <= prevExpenses ? 'Spending decreased from last month' : 'Spending increased from last month'}
                detail={`Last month: ${fmt.currency(prevExpenses)} → This month: ${fmt.currency(monthExpenses)}`}
              />
              <InsightCard
                type={topCatPct > 40 ? 'warning' : 'info'}
                icon="🏆"
                title="Top Spending Category"
                value={topCat ? fmt.currency(topCat.value) : 'N/A'}
                sub={topCat ? `${topCat.name} — ${topCatPct.toFixed(0)}% of income` : 'No expenses this month'}
                detail={topCatPct > 40 ? 'This category dominates your spending. Consider reducing.' : 'Category concentration looks healthy'}
              />
              <InsightCard
                type={fastestGrowing.cat ? (fastestGrowing.growth > 50 ? 'danger' : 'warning') : 'info'}
                icon="⚡"
                title="Fastest Growing Category"
                value={fastestGrowing.cat ? `+${fastestGrowing.growth.toFixed(0)}%` : 'N/A'}
                sub={fastestGrowing.cat ? `${fastestGrowing.cat} grew the most` : 'Not enough data'}
                detail={fastestGrowing.cat ? `${fmt.currency(fastestGrowing.prev)} → ${fmt.currency(fastestGrowing.curr)} this month` : undefined}
              />
              <InsightCard
                type={projectedMonthly <= monthIncome * 0.8 ? 'success' : 'warning'}
                icon="📅"
                title="Daily Average Spend"
                value={fmt.currency(dailyAvg)}
                sub={`Projected month total: ${fmt.currency(projectedMonthly)}`}
                detail={`Based on ${daysPassed} days of data`}
              />
              <InsightCard
                type={concentrationPct > 70 ? 'warning' : 'success'}
                icon="🎯"
                title="Category Concentration"
                value={`${concentrationPct.toFixed(0)}%`}
                sub={`Top 3 categories = ${concentrationPct.toFixed(0)}% of spending`}
                detail={concentrationPct > 70 ? 'High concentration — diversifying might reduce risk' : 'Spending is spread across categories'}
              />
            </div>
          </div>

          {/* Member Spending Comparison */}
          {state.members.length > 1 && (
            <div>
              <h2 className="font-display font-semibold text-sm uppercase tracking-widest mb-3" style={{ color: 'var(--text-muted)' }}>
                Member Analysis
              </h2>
              <div className="card p-5">
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                  <div>
                    <h3 className="font-display font-semibold text-sm mb-4" style={{ color: 'var(--text-primary)' }}>
                      Spending by Member
                    </h3>
                    <ResponsiveContainer width="100%" height={200}>
                      <BarChart data={memberSpending} layout="vertical" margin={{ left: 10 }}>
                        <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                        <XAxis type="number" tick={{ fontSize: 10 }} tickFormatter={v => fmt.currency(v, true)} />
                        <YAxis dataKey="name" type="category" tick={{ fontSize: 12 }} width={70} />
                        <Tooltip formatter={v => [fmt.currency(v), 'Spent']} />
                        <Bar dataKey="amount" radius={[0, 6, 6, 0]}>
                          {memberSpending.map((m, i) => <Cell key={i} fill={m.color} />)}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="space-y-3">
                    {memberSpending.map((m, i) => (
                      <div key={i} className="p-3 rounded-lg" style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}>
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <span className="w-3 h-3 rounded-full" style={{ background: m.color }} />
                            <span className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>{m.name}</span>
                          </div>
                          <span className="stat-num font-bold text-sm" style={{ color: '#FB7185' }}>
                            {fmt.currency(m.amount)}
                          </span>
                        </div>
                        <div className="progress-bar">
                          <div
                            className="progress-fill"
                            style={{
                              width: `${memberSpending[0].amount > 0 ? (m.amount / memberSpending[0].amount) * 100 : 0}%`,
                              background: m.color,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Trend Chart */}
          <div>
            <h2 className="font-display font-semibold text-sm uppercase tracking-widest mb-3" style={{ color: 'var(--text-muted)' }}>
              6-Month Trends
            </h2>
            <div className="card p-5">
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={monthlyData} margin={{ top: 5, right: 5, bottom: 0, left: -20 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 10 }} tickFormatter={v => fmt.currency(v, true)} />
                  <Tooltip formatter={v => fmt.currency(v)} />
                  <Bar dataKey="income" fill="#10B98150" stroke="#10B981" strokeWidth={1.5} radius={[4,4,0,0]} name="Income" />
                  <Bar dataKey="expenses" fill="#F43F5E50" stroke="#F43F5E" strokeWidth={1.5} radius={[4,4,0,0]} name="Expenses" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Category Breakdown */}
          <div>
            <h2 className="font-display font-semibold text-sm uppercase tracking-widest mb-3" style={{ color: 'var(--text-muted)' }}>
              Category Deep Dive
            </h2>
            <div className="card overflow-hidden">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Category</th>
                    <th>This Month</th>
                    <th>Last Month</th>
                    <th>Change</th>
                    <th>% of Income</th>
                  </tr>
                </thead>
                <tbody>
                  {currCats.map((c, i) => {
                    const prev = prevCats[c.name] || 0;
                    const change = prev > 0 ? ((c.value - prev) / prev) * 100 : null;
                    const pctIncome = monthIncome > 0 ? (c.value / monthIncome) * 100 : 0;
                    return (
                      <tr key={i}>
                        <td>
                          <div className="flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-full" style={{ background: categoryColor(c.name) }} />
                            <span style={{ color: 'var(--text-primary)' }}>{c.name}</span>
                          </div>
                        </td>
                        <td className="stat-num font-semibold" style={{ color: 'var(--text-primary)' }}>
                          {fmt.currency(c.value)}
                        </td>
                        <td className="stat-num" style={{ color: 'var(--text-secondary)' }}>
                          {prev > 0 ? fmt.currency(prev) : '—'}
                        </td>
                        <td>
                          {change !== null ? (
                            <span className="text-xs font-bold" style={{ color: change > 0 ? '#FB7185' : '#34D399' }}>
                              {change > 0 ? '↑' : '↓'} {Math.abs(change).toFixed(1)}%
                            </span>
                          ) : '—'}
                        </td>
                        <td>
                          <div className="flex items-center gap-2">
                            <div className="progress-bar flex-1" style={{ height: '4px', maxWidth: '60px' }}>
                              <div className="progress-fill" style={{ width: `${Math.min(100, pctIncome)}%`, background: categoryColor(c.name) }} />
                            </div>
                            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{pctIncome.toFixed(0)}%</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {currCats.length === 0 && (
                    <tr>
                      <td colSpan={5} className="text-center py-8" style={{ color: 'var(--text-muted)' }}>
                        No expenses this month
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
