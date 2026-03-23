import { useState } from 'react';
import { useApp } from '../store/AppContext.jsx';
import { ProgressRing, SectionHeader, Button, Dot, MiniSparkline } from '../components/UI/index.jsx';
import { fmt, getCurrentMonthKey, healthScoreColor, categoryColor, getLast6Months, getMonthKey } from '../utils/formatters.js';
import { getDashboardMetrics, getMonthlyTrends, getCategoryExpenses, getBudgetStatus, getGoalStatus, getMonthlyExpenses, getMonthlyIncome } from '../utils/calculations.js';
import { AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { differenceInDays, parseISO } from 'date-fns';
import { AlertTriangle } from 'lucide-react';

const TT = ({ active, payload, label }) => {
  if (!active||!payload?.length) return null;
  return (
    <div style={{background:'var(--bg-elevated)',border:'1px solid var(--border-bright)',borderRadius:10,padding:'10px 14px',fontSize:12}}>
      <p className="font-semibold mb-1.5" style={{color:'var(--text-primary)'}}>{label}</p>
      {payload.map((p,i)=>(
        <div key={i} className="flex items-center gap-2 mb-0.5">
          <span className="w-2 h-2 rounded-full" style={{background:p.color}}/>
          <span style={{color:'var(--text-secondary)'}}>{p.name}:</span>
          <span className="font-semibold" style={{color:'var(--text-primary)'}}>{fmt.currency(p.value,true)}</span>
        </div>
      ))}
    </div>
  );
};

function BigMetricCard({ label, value, sub, color, icon, badge, trend, sparkData }) {
  const isPositive = trend >= 0;
  return (
    <div className="rounded-2xl p-4 relative overflow-hidden" style={{background:`linear-gradient(135deg,${color}12,${color}06)`,border:`1px solid ${color}30`}}>
      <div className="absolute top-3 right-3 text-2xl opacity-20">{icon}</div>
      <div className="flex items-center gap-2 mb-1">
        <span className="text-lg">{icon}</span>
        {badge && <span className="text-xs px-2 py-0.5 rounded-full font-bold" style={{background:`${color}20`,color}}>{badge}</span>}
      </div>
      <p className="text-xs font-bold uppercase tracking-widest mb-1" style={{color:'var(--text-muted)'}}>{label}</p>
      <p className="stat-num text-2xl font-bold mb-1" style={{color}}>{value}</p>
      {sub && <p className="text-xs" style={{color:'var(--text-secondary)'}}>{sub}</p>}
      {trend !== undefined && (
        <p className="text-xs font-semibold mt-1" style={{color: isPositive?'#10B981':'#F43F5E'}}>
          {isPositive?'↑':'↓'} {Math.abs(trend).toFixed(1)}% vs last month
        </p>
      )}
      {sparkData && sparkData.length > 1 && (
        <div className="mt-2 opacity-70">
          <MiniSparkline data={sparkData} color={color} height={28}/>
        </div>
      )}
    </div>
  );
}

export default function Dashboard({ setActiveTab }) {
  const { state } = useApp();
  const currentMonth = getCurrentMonthKey();
  const metrics = getDashboardMetrics(state);
  const trends = getMonthlyTrends(state.expenses, state.incomes);
  const categoryData = getCategoryExpenses(state.expenses, currentMonth).slice(0, 6);
  const budgetStatuses = getBudgetStatus(state.budgets, state.expenses, currentMonth).slice(0, 4);
  const recentExpenses = [...state.expenses].sort((a,b)=>new Date(b.date)-new Date(a.date)).slice(0,5);
  const healthColor = healthScoreColor(metrics.healthScore);

  const last6 = getLast6Months();
  const expSparkline = last6.map(m => getMonthlyExpenses(state.expenses, m));
  const incSparkline = last6.map(m => getMonthlyIncome(state.incomes, m));

  const hasData = state.expenses.length > 0 || state.incomes.length > 0;

  if (!hasData) {
    return (
      <div className="animate-fade-in">
        <div className="mb-5">
          <h1 className="font-display font-bold text-2xl" style={{color:'var(--text-primary)'}}>Dashboard</h1>
          <p className="text-sm" style={{color:'var(--text-muted)'}}>{new Date().toLocaleDateString('en-IN',{weekday:'long',year:'numeric',month:'long',day:'numeric'})}</p>
        </div>
        <div className="rounded-2xl p-8 text-center mb-4" style={{background:'linear-gradient(135deg,rgba(6,182,212,0.08),rgba(139,92,246,0.06))',border:'1px solid rgba(6,182,212,0.2)'}}>
          <div className="text-5xl mb-3">🚀</div>
          <h2 className="font-display font-bold text-xl mb-2" style={{color:'var(--text-primary)'}}>Welcome to FinTrack</h2>
          <p className="text-sm mb-6 max-w-xs mx-auto" style={{color:'var(--text-muted)'}}>Start by adding your income, then log your first expense to unlock your full financial dashboard.</p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button onClick={()=>setActiveTab('settings')}>💰 Set Income</Button>
            <Button variant="secondary" onClick={()=>setActiveTab('expenses')}>+ Add Expense</Button>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {[['📊','Expenses','Track every rupee'],['🎯','Goals','Set savings targets'],['📈','Invest','Plan your future'],['🛡️','Budgets','Control spending']].map(([icon,title,desc],i)=>(
            <div key={i} className="card p-4 text-center">
              <div className="text-2xl mb-1">{icon}</div>
              <p className="font-semibold text-sm" style={{color:'var(--text-primary)'}}>{title}</p>
              <p className="text-xs" style={{color:'var(--text-muted)'}}>{desc}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-5">
      <div>
        <h1 className="font-display font-bold text-2xl" style={{color:'var(--text-primary)'}}>Dashboard</h1>
        <p className="text-sm" style={{color:'var(--text-muted)'}}>{new Date().toLocaleDateString('en-IN',{weekday:'long',month:'long',day:'numeric'})}</p>
      </div>

      {/* AMOUNT LEFT HIGHLIGHT CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="rounded-2xl p-5 relative overflow-hidden" style={{background:metrics.monthLeft>=0?'linear-gradient(135deg,rgba(6,182,212,0.15),rgba(16,185,129,0.08))':'linear-gradient(135deg,rgba(244,63,94,0.15),rgba(245,158,11,0.08))',border:`1px solid ${metrics.monthLeft>=0?'rgba(6,182,212,0.35)':'rgba(244,63,94,0.35)'}`}}>
          <div className="absolute -right-4 -top-4 text-7xl opacity-10">₹</div>
          <p className="text-xs font-bold uppercase tracking-widest mb-2" style={{color:'var(--text-muted)'}}>Left This Month</p>
          <p className="stat-num text-3xl font-bold mb-1" style={{color:metrics.monthLeft>=0?'#22D3EE':'#FB7185'}}>{fmt.currency(Math.abs(metrics.monthLeft),true)}</p>
          <p className="text-xs" style={{color:'var(--text-secondary)'}}>Income {fmt.currency(metrics.monthIncome,true)} · Spent {fmt.currency(metrics.monthExpenses,true)}</p>
          {metrics.monthLeft>=0 && <p className="text-xs mt-1 font-semibold" style={{color:'#10B981'}}>Savings rate: {metrics.monthSavingsRate.toFixed(1)}%</p>}
          {metrics.monthLeft<0 && <p className="text-xs mt-1 font-semibold" style={{color:'#F43F5E'}}>⚠️ Over budget by this amount</p>}
        </div>
        <div className="rounded-2xl p-5 relative overflow-hidden" style={{background:metrics.yearLeft>=0?'linear-gradient(135deg,rgba(139,92,246,0.15),rgba(6,182,212,0.08))':'linear-gradient(135deg,rgba(244,63,94,0.15),rgba(245,158,11,0.08))',border:`1px solid ${metrics.yearLeft>=0?'rgba(139,92,246,0.35)':'rgba(244,63,94,0.35)'}`}}>
          <div className="absolute -right-4 -top-4 text-7xl opacity-10">📅</div>
          <p className="text-xs font-bold uppercase tracking-widest mb-2" style={{color:'var(--text-muted)'}}>Left This Year</p>
          <p className="stat-num text-3xl font-bold mb-1" style={{color:metrics.yearLeft>=0?'#A78BFA':'#FB7185'}}>{fmt.currency(Math.abs(metrics.yearLeft),true)}</p>
          <p className="text-xs" style={{color:'var(--text-secondary)'}}>Income {fmt.currency(metrics.yearIncome,true)} · Spent {fmt.currency(metrics.yearExpenses,true)}</p>
        </div>
      </div>

      {/* 4 STAT CARDS */}
      <div className="grid grid-cols-2 gap-3">
        <BigMetricCard label="Income" value={fmt.currency(metrics.monthIncome,true)} color="#10B981" icon="💵" trend={metrics.incomeChange} trendPositive={true} sparkData={incSparkline}/>
        <BigMetricCard label="Expenses" value={fmt.currency(metrics.monthExpenses,true)} color="#F43F5E" icon="💸" trend={metrics.expensesChange} trendPositive={false} sparkData={expSparkline}/>
        <BigMetricCard label="Health Score" value={`${metrics.healthScore}/100`} color={healthColor} icon="❤️" sub={metrics.healthScore>=80?'Excellent':metrics.healthScore>=60?'Good':metrics.healthScore>=40?'Fair':'Needs work'}/>
        <BigMetricCard label="Budget Used" value={metrics.totalBudget>0?`${metrics.budgetUtilization.toFixed(0)}%`:'—'} color={metrics.budgetUtilization>100?'#F43F5E':metrics.budgetUtilization>80?'#F59E0B':'#8B5CF6'} icon="📊" sub={metrics.totalBudget>0?`of ${fmt.currency(metrics.totalBudget,true)}`:'Set budgets to track'}/>
      </div>

      {/* TREND CHART */}
      <div className="card p-4">
        <h3 className="font-display font-semibold text-sm mb-4" style={{color:'var(--text-primary)'}}>6-Month Trend</h3>
        <ResponsiveContainer width="100%" height={180}>
          <AreaChart data={trends} margin={{top:5,right:0,bottom:0,left:-25}}>
            <defs>
              <linearGradient id="ig" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#10B981" stopOpacity={0.4}/><stop offset="100%" stopColor="#10B981" stopOpacity={0}/></linearGradient>
              <linearGradient id="eg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#F43F5E" stopOpacity={0.4}/><stop offset="100%" stopColor="#F43F5E" stopOpacity={0}/></linearGradient>
              <linearGradient id="sg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#06B6D4" stopOpacity={0.35}/><stop offset="100%" stopColor="#06B6D4" stopOpacity={0}/></linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false}/>
            <XAxis dataKey="month" tick={{fontSize:11}}/>
            <YAxis tick={{fontSize:10}} tickFormatter={v=>fmt.currency(v,true)}/>
            <Tooltip content={<TT/>}/>
            <Area type="monotone" dataKey="income" stroke="#10B981" fill="url(#ig)" strokeWidth={2} name="Income"/>
            <Area type="monotone" dataKey="expenses" stroke="#F43F5E" fill="url(#eg)" strokeWidth={2} name="Expenses"/>
            <Area type="monotone" dataKey="savings" stroke="#06B6D4" fill="url(#sg)" strokeWidth={2} name="Savings"/>
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* CATEGORY BREAKDOWN */}
      {categoryData.length > 0 && (
        <div className="card p-4">
          <SectionHeader title="Spending by Category" sub="This month" action={<button className="text-xs font-semibold" style={{color:'var(--cyan)'}} onClick={()=>setActiveTab('expenses')}>View all →</button>}/>
          <div className="flex items-center gap-4">
            <div style={{width:120,height:120,flexShrink:0}}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart><Pie data={categoryData} cx="50%" cy="50%" innerRadius={32} outerRadius={55} paddingAngle={3} dataKey="value">
                  {categoryData.map((e,i)=><Cell key={i} fill={categoryColor(e.name)}/>)}
                </Pie></PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex-1 space-y-1.5">
              {categoryData.map((c,i)=>(
                <div key={i} className="flex items-center gap-2 text-xs">
                  <Dot color={categoryColor(c.name)}/>
                  <span className="flex-1 truncate" style={{color:'var(--text-secondary)'}}>{c.name}</span>
                  <span className="stat-num font-semibold" style={{color:'var(--text-primary)'}}>{fmt.currency(c.value,true)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* BUDGET STATUS */}
      {budgetStatuses.length > 0 && (
        <div className="card p-4">
          <SectionHeader title="Budget Status" action={<button className="text-xs font-semibold" style={{color:'var(--cyan)'}} onClick={()=>setActiveTab('budgets')}>Manage →</button>}/>
          <div className="space-y-3">
            {budgetStatuses.map((b,i)=>(
              <div key={i}>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-sm font-semibold" style={{color:'var(--text-primary)'}}>{b.category}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs stat-num" style={{color:'var(--text-secondary)'}}>{fmt.currency(b.spent,true)} / {fmt.currency(b.limit,true)}</span>
                    {b.status==='over' && <AlertTriangle size={12} style={{color:'#F43F5E'}}/>}
                  </div>
                </div>
                <div className="progress-bar">
                  <div className="progress-fill" style={{width:`${b.pct}%`,background:b.status==='over'?'#F43F5E':b.status==='warning'?'#F59E0B':'#10B981'}}/>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* RECENT TRANSACTIONS */}
      <div className="card p-4">
        <SectionHeader title="Recent" action={<button className="text-xs font-semibold" style={{color:'var(--cyan)'}} onClick={()=>setActiveTab('expenses')}>View all →</button>}/>
        {recentExpenses.length === 0 ? (
          <p className="text-sm text-center py-4" style={{color:'var(--text-muted)'}}>No expenses yet</p>
        ) : (
          <div className="space-y-0">
            {recentExpenses.map((e,i)=>(
              <div key={e.id} className="flex items-center gap-3 py-2.5 border-b last:border-0" style={{borderColor:'rgba(255,255,255,0.04)'}}>
                <div className="w-9 h-9 rounded-xl flex items-center justify-center text-base flex-shrink-0" style={{background:`${categoryColor(e.category)}18`}}>
                  {categoryEmoji(e.category)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate" style={{color:'var(--text-primary)'}}>{e.merchant||e.category}</p>
                  <p className="text-xs" style={{color:'var(--text-muted)'}}>{fmt.date(e.date)}</p>
                </div>
                <span className="text-sm font-bold stat-num flex-shrink-0" style={{color:'#FB7185'}}>-{fmt.currency(e.amount,true)}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* GOALS SNAPSHOT */}
      {state.goals.filter(g=>!g.completed).length > 0 && (
        <div className="card p-4">
          <SectionHeader title="Goals" action={<button className="text-xs font-semibold" style={{color:'var(--cyan)'}} onClick={()=>setActiveTab('goals')}>View all →</button>}/>
          <div className="grid grid-cols-2 gap-3">
            {state.goals.filter(g=>!g.completed).slice(0,4).map((g,i)=>{
              const pct=g.targetAmount>0?Math.min(100,(g.currentAmount/g.targetAmount)*100):0;
              const daysLeft=differenceInDays(parseISO(g.deadline),new Date());
              return (
                <div key={g.id} className="p-3 rounded-xl" style={{background:'var(--bg-elevated)',border:'1px solid var(--border)'}}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-lg">{g.icon||'🎯'}</span>
                    <span className="text-xs font-semibold" style={{color:daysLeft<30?'#F59E0B':'#10B981'}}>{fmt.relative(daysLeft)}</span>
                  </div>
                  <p className="text-xs font-semibold mb-2 truncate" style={{color:'var(--text-primary)'}}>{g.name}</p>
                  <div className="progress-bar mb-1"><div className="progress-fill" style={{width:`${pct}%`,background:'linear-gradient(90deg,#06B6D4,#8B5CF6)'}}/></div>
                  <p className="text-xs stat-num" style={{color:'var(--text-muted)'}}>{pct.toFixed(0)}% · {fmt.currency(g.targetAmount,true)}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function categoryEmoji(cat) {
  const map={food:'🍽️',groceries:'🛒',rent:'🏠',travel:'✈️',fuel:'⛽',shopping:'🛍️',bills:'📋',health:'💊',emi:'🏦',education:'📚',entertainment:'🎬',investments:'📈',miscellaneous:'📦'};
  return map[(cat||'').toLowerCase()]||'💳';
}
