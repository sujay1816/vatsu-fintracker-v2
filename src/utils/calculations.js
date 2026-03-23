import { parseISO, differenceInDays, differenceInMonths } from 'date-fns';
import { getMonthKey, getCurrentMonthKey, getCurrentYearKey, getLast6Months } from './formatters.js';

export function getMonthlyIncome(incomes, monthKey) {
  return incomes.filter(i => i.month === monthKey).reduce((s,i) => s+i.amount, 0);
}
export function getYearlyIncome(incomes, year) {
  return incomes.filter(i => i.month.startsWith(String(year))).reduce((s,i) => s+i.amount, 0);
}
export function getMonthlyExpenses(expenses, monthKey) {
  return expenses.filter(e => getMonthKey(e.date) === monthKey).reduce((s,e) => s+e.amount, 0);
}
export function getYearlyExpenses(expenses, year) {
  return expenses.filter(e => e.date.startsWith(String(year))).reduce((s,e) => s+e.amount, 0);
}
export function getCategoryExpenses(expenses, monthKey=null) {
  const filtered = monthKey ? expenses.filter(e => getMonthKey(e.date)===monthKey) : expenses;
  const map = {};
  filtered.forEach(e => { const c=e.category||'Miscellaneous'; map[c]=(map[c]||0)+e.amount; });
  return Object.entries(map).map(([name,value])=>({name,value})).sort((a,b)=>b.value-a.value);
}

export function getPrevMonthKey(monthKey) {
  const [year,month] = monthKey.split('-').map(Number);
  if (month===1) return `${year-1}-12`;
  return `${year}-${String(month-1).padStart(2,'0')}`;
}

export function getDashboardMetrics(state) {
  const curr = getCurrentMonthKey();
  const prev = getPrevMonthKey(curr);
  const year = getCurrentYearKey();

  const monthIncome = getMonthlyIncome(state.incomes, curr);
  const monthExpenses = getMonthlyExpenses(state.expenses, curr);
  const monthLeft = monthIncome - monthExpenses;
  const monthSavingsRate = monthIncome > 0 ? (monthLeft/monthIncome)*100 : 0;

  const yearIncome = getYearlyIncome(state.incomes, year);
  const yearExpenses = getYearlyExpenses(state.expenses, year);
  const yearLeft = yearIncome - yearExpenses;

  const prevExpenses = getMonthlyExpenses(state.expenses, prev);
  const prevIncome = getMonthlyIncome(state.incomes, prev);
  const expensesChange = prevExpenses > 0 ? ((monthExpenses-prevExpenses)/prevExpenses)*100 : 0;
  const incomeChange = prevIncome > 0 ? ((monthIncome-prevIncome)/prevIncome)*100 : 0;

  const monthBudgets = state.budgets.filter(b => b.month===curr);
  const totalBudget = monthBudgets.reduce((s,b)=>s+b.limit,0);
  const budgetUtilization = totalBudget > 0 ? (monthExpenses/totalBudget)*100 : 0;

  const healthScore = calculateHealthScore(state, curr);

  return { monthIncome, monthExpenses, monthLeft, monthSavingsRate, yearIncome, yearExpenses, yearLeft, expensesChange, incomeChange, totalBudget, budgetUtilization, healthScore };
}

export function calculateHealthScore(state, monthKey) {
  let score = 60;
  const income = getMonthlyIncome(state.incomes, monthKey);
  const expenses = getMonthlyExpenses(state.expenses, monthKey);
  if (income === 0) return 50;
  const savingsRate = ((income-expenses)/income)*100;
  if (savingsRate < 0) score -= 25;
  else if (savingsRate < 10) score -= 10;
  else if (savingsRate >= 20) score += 20;
  else if (savingsRate >= 10) score += 10;
  const budgets = state.budgets.filter(b => b.month===monthKey);
  if (budgets.length > 0) {
    const overBudget = getBudgetStatus(budgets, state.expenses, monthKey).filter(b=>b.status==='over');
    score -= overBudget.length * 8;
  }
  if (state.goals.length > 0) score += 10;
  return Math.max(10, Math.min(100, Math.round(score)));
}

export function getMonthlyTrends(expenses, incomes) {
  return getLast6Months().map(m => {
    const [y,mo] = m.split('-');
    const label = new Date(Number(y),Number(mo)-1).toLocaleString('en',{month:'short'});
    const exp = getMonthlyExpenses(expenses, m);
    const inc = getMonthlyIncome(incomes, m);
    return { month: label, expenses: exp, income: inc, savings: Math.max(0,inc-exp) };
  });
}

export function getBudgetStatus(budgets, expenses, monthKey) {
  return budgets
    .filter(b => b.month===monthKey)
    .map(b => {
      const spent = expenses.filter(e=>e.category===b.category && getMonthKey(e.date)===monthKey).reduce((s,e)=>s+e.amount,0);
      const pct = b.limit > 0 ? (spent/b.limit)*100 : 0;
      return { ...b, spent, remaining: Math.max(0,b.limit-spent), pct: Math.min(100,pct), status: pct>=100?'over':pct>=80?'warning':'safe' };
    })
    .sort((a,b)=>b.pct-a.pct);
}

export function getGoalStatus(goal) {
  const pct = goal.targetAmount > 0 ? (goal.currentAmount/goal.targetAmount)*100 : 0;
  const deadline = parseISO(goal.deadline);
  const daysLeft = differenceInDays(deadline, new Date());
  const monthsLeft = Math.max(0, differenceInMonths(deadline, new Date()));
  const needed = monthsLeft > 0 ? ((goal.targetAmount-goal.currentAmount)/monthsLeft) : (goal.targetAmount-goal.currentAmount);
  const onTrack = needed <= (goal.monthlyContribution||0);
  return { pct: Math.min(100,pct), daysLeft, monthsLeft, needed, onTrack };
}

export function getInvestmentSuggestions(state) {
  const curr = getCurrentMonthKey();
  const monthIncome = getMonthlyIncome(state.incomes, curr);
  const monthExpenses = getMonthlyExpenses(state.expenses, curr);
  const surplus = Math.max(0, monthIncome - monthExpenses);
  if (monthIncome === 0) return [];
  const savingsRate = surplus/monthIncome;
  const suggestions = [];
  const emergencyGoal = state.goals.find(g=>g.type==='emergency');
  const emergencyTarget = monthExpenses*6;
  const emergencyCurrent = emergencyGoal?.currentAmount||0;
  if (emergencyCurrent < emergencyTarget) {
    suggestions.push({ name:'Emergency Fund', icon:'🛡️', allocation:Math.round(Math.min(surplus*0.3,emergencyTarget-emergencyCurrent)), pct:30, why:`Build 6 months of expenses (₹${(emergencyTarget/1000).toFixed(0)}K) as safety net`, type:'safety', color:'#10B981', risk:'Very Low', vehicle:'High-yield savings / Liquid fund' });
  }
  if (surplus > 5000) suggestions.push({ name:'SIP — Mutual Funds', icon:'📈', allocation:Math.round(surplus*0.35), pct:35, why:'Equity SIPs benefit from rupee cost averaging over time', type:'growth', color:'#06B6D4', risk:'Medium', vehicle:'Index Fund SIP / Flexi-cap Fund' });
  if (surplus > 10000 && savingsRate > 0.2) suggestions.push({ name:'PPF', icon:'🏛️', allocation:Math.round(Math.min(surplus*0.15,12500)), pct:15, why:'Tax-free returns with government backing', type:'tax_saving', color:'#8B5CF6', risk:'Very Low', vehicle:'PPF Account (15-year)' });
  if (surplus > 8000) suggestions.push({ name:'Digital Gold / SGBs', icon:'🥇', allocation:Math.round(surplus*0.10), pct:10, why:'Hedge against inflation, keep 5-10% in gold', type:'hedge', color:'#F59E0B', risk:'Low', vehicle:'Sovereign Gold Bonds / Gold ETF' });
  if (surplus > 5000) suggestions.push({ name:'Fixed Deposit', icon:'🏦', allocation:Math.round(surplus*0.10), pct:10, why:'Guaranteed returns for short-term goals', type:'stable', color:'#3B82F6', risk:'Very Low', vehicle:'Bank FD / Corporate FD' });
  return suggestions;
}
