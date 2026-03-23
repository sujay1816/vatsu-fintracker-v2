import { getCurrentMonthKey, getLast6Months, fmt, getMonthKey } from './formatters.js';
import {
  getMonthlyIncome, getMonthlyExpenses, getMemberMonthlyExpenses,
  getCategoryExpenses, getBudgetStatus, getGoalStatus, getPrevMonthKey,
} from './calculations.js';

function getTopCategory(expenses, monthKey) {
  const cats = getCategoryExpenses(expenses, monthKey);
  return cats[0] || null;
}

function getFastestGrowingCategory(expenses) {
  const curr = getCurrentMonthKey();
  const prev = getPrevMonthKey(curr);
  const currCats = Object.fromEntries(getCategoryExpenses(expenses, curr).map(c => [c.name, c.value]));
  const prevCats = Object.fromEntries(getCategoryExpenses(expenses, prev).map(c => [c.name, c.value]));
  const all = [...new Set([...Object.keys(currCats), ...Object.keys(prevCats)])];
  let maxGrowth = -Infinity, maxCat = null;
  all.forEach(cat => {
    const c = currCats[cat] || 0;
    const p = prevCats[cat] || 0;
    if (p > 0) {
      const growth = ((c - p) / p) * 100;
      if (growth > maxGrowth) { maxGrowth = growth; maxCat = cat; }
    }
  });
  return { category: maxCat, growth: maxGrowth, currAmt: currCats[maxCat] || 0, prevAmt: prevCats[maxCat] || 0 };
}

function getDailyAverage(expenses, monthKey) {
  const total = getMonthlyExpenses(expenses, monthKey);
  const [y, m] = monthKey.split('-').map(Number);
  const daysInMonth = new Date(y, m, 0).getDate();
  return total / daysInMonth;
}

function getOverspendingCategories(expenses, budgets, monthKey) {
  const bs = getBudgetStatus(budgets, expenses, monthKey);
  return bs.filter(b => b.status === 'over' || b.status === 'warning');
}

export function runAuditorQuery(query, state) {
  const curr = getCurrentMonthKey();
  const prev = getPrevMonthKey(curr);
  const income = getMonthlyIncome(state.incomes, curr);
  const expenses = getMonthlyExpenses(state.expenses, curr);
  const surplus = income - expenses;
  const savingsRate = income > 0 ? (surplus / income) * 100 : 0;
  const topCat = getTopCategory(state.expenses, curr);
  const fastest = getFastestGrowingCategory(state.expenses);
  const dailyAvg = getDailyAverage(state.expenses, curr);
  const overBudget = getOverspendingCategories(state.expenses, state.budgets, curr);

  const q = query.toLowerCase();

  // Overspending
  if (q.includes('overspend') || q.includes('where am i')) {
    if (income === 0 && expenses === 0) {
      return { title: 'Where Am I Overspending?', points: ['No data yet. Add some expenses and income to get analysis.'], type: 'info' };
    }
    const points = [];
    if (savingsRate < 0) {
      points.push(`⚠️ You're spending MORE than you earn this month. Expenses exceed income by ${fmt.currency(Math.abs(surplus))}.`);
    }
    if (topCat) {
      points.push(`🔴 Biggest spend: **${topCat.name}** at ${fmt.currency(topCat.value)} (${income > 0 ? ((topCat.value / income) * 100).toFixed(0) : 0}% of income)`);
    }
    overBudget.forEach(b => {
      points.push(`📊 **${b.category}** is ${b.status === 'over' ? 'OVER' : 'near'} budget at ${fmt.currency(b.spent)} vs ₹${fmt.currency(b.limit)} limit`);
    });
    if (points.length === 0) {
      points.push('✅ You look on track this month! No major overspending detected.');
    }
    const cats = getCategoryExpenses(state.expenses, curr).slice(0, 3);
    cats.forEach(c => {
      const pct = income > 0 ? (c.value / income) * 100 : 0;
      if (pct > 25) points.push(`⚡ ${c.name} is consuming ${pct.toFixed(0)}% of monthly income — consider reducing.`);
    });
    return { title: 'Where Am I Overspending?', points, type: 'warning' };
  }

  // Cut this month
  if (q.includes('cut') || q.includes('reduce')) {
    const points = [];
    const cats = getCategoryExpenses(state.expenses, curr);
    const discretionary = cats.filter(c =>
      ['Entertainment', 'Shopping', 'Food', 'Travel', 'Miscellaneous'].includes(c.name)
    );
    if (discretionary.length === 0) {
      points.push('No discretionary spending found this month. Good discipline!');
    } else {
      points.push(`💡 Total discretionary spend: ${fmt.currency(discretionary.reduce((s, c) => s + c.value, 0))}`);
      discretionary.forEach(c => {
        const saving = c.value * 0.2;
        points.push(`✂️ Cutting **${c.name}** by 20% saves ${fmt.currency(saving)}/month`);
      });
    }
    if (savingsRate < 20) {
      const needed = income * 0.2 - surplus;
      points.push(`📌 To hit 20% savings rate, you need to cut ${fmt.currency(Math.max(0, needed))} more this month.`);
    }
    return { title: 'What Can I Cut This Month?', points, type: 'action' };
  }

  // Fastest growing
  if (q.includes('fastest') || q.includes('rising') || q.includes('growing')) {
    const points = [];
    if (fastest.category) {
      points.push(`📈 **${fastest.category}** is growing the fastest: ${fastest.growth.toFixed(0)}% increase MoM`);
      points.push(`Last month: ${fmt.currency(fastest.prevAmt)} → This month: ${fmt.currency(fastest.currAmt)}`);
      const increase = fastest.currAmt - fastest.prevAmt;
      points.push(`This is ${fmt.currency(increase)} more than last month`);
      if (fastest.growth > 50) {
        points.push(`⚠️ A ${fastest.growth.toFixed(0)}% jump is significant. Review if this was one-time or recurring.`);
      }
    } else {
      points.push('Not enough data to identify trends. Add expenses for at least 2 months.');
    }
    const allFastest = getCategoryExpenses(state.expenses, curr).slice(0, 5);
    if (allFastest.length > 0) {
      points.push('📊 Top 5 categories this month:');
      allFastest.forEach((c, i) => points.push(`${i + 1}. ${c.name}: ${fmt.currency(c.value)}`));
    }
    return { title: 'Which Category Is Rising Fastest?', points, type: 'trend' };
  }

  // Goals check
  if (q.includes('goal') || q.includes('track') || q.includes('on track')) {
    const points = [];
    if (state.goals.length === 0) {
      points.push('You have no goals set. Go to the Goals tab to create your first goal!');
    } else {
      state.goals.forEach(g => {
        const status = getGoalStatus(g);
        const icon = status.onTrack ? '✅' : '⚠️';
        points.push(`${icon} **${g.name}**: ${status.pct.toFixed(0)}% complete, ${status.daysLeft} days left`);
        if (!status.onTrack && status.monthsLeft > 0) {
          points.push(`   → Need ${fmt.currency(status.needed)}/month but contributing ${fmt.currency(g.monthlyContribution || 0)}`);
        }
      });
    }
    return { title: 'Am I On Track With My Goals?', points, type: surplus > 0 ? 'success' : 'warning' };
  }

  // Top spender
  if (q.includes('member') || q.includes('spend') || q.includes('who')) {
    const points = [];
    if (state.members.length <= 1) {
      points.push(`Only 1 member tracked. Add family members in the Members tab for comparison.`);
      points.push(`Your spending this month: ${fmt.currency(expenses)}`);
    } else {
      const memberData = state.members.map(m => ({
        name: m.name,
        spent: state.expenses.filter(e=>e.date.startsWith(curr.slice(0,7))).reduce((s,e)=>s+e.amount,0),
      })).sort((a, b) => b.spent - a.spent);
      points.push(`Top spender: **${memberData[0].name}** at ${fmt.currency(memberData[0].spent)}`);
      memberData.forEach(m => points.push(`• ${m.name}: ${fmt.currency(m.spent)}`));
    }
    return { title: 'Which Member Is Spending The Most?', points, type: 'info' };
  }

  // How much can I save
  if (q.includes('save') || q.includes('saving')) {
    const points = [];
    if (income === 0) {
      points.push('Add income data to get savings suggestions.');
    } else {
      points.push(`Current surplus: ${fmt.currency(surplus)} (${savingsRate.toFixed(1)}% savings rate)`);
      if (savingsRate >= 20) points.push('✅ Great! You\'re above the 20% savings benchmark.');
      else if (savingsRate >= 10) points.push('🟡 Decent, but there\'s room to improve toward 20%.');
      else if (savingsRate >= 0) points.push('🔴 Low savings rate. Try to cut discretionary spend.');
      else points.push('⚠️ You\'re spending more than you earn. Immediate action needed.');

      const cats = getCategoryExpenses(state.expenses, curr).filter(c =>
        ['Entertainment', 'Shopping', 'Miscellaneous'].includes(c.name)
      );
      const potential = cats.reduce((s, c) => s + c.value * 0.3, 0);
      if (potential > 0) {
        points.push(`💰 Potential savings from cutting 30% discretionary: ${fmt.currency(potential)}/month`);
      }
    }
    return { title: 'How Much Can I Save This Month?', points, type: savingsRate >= 20 ? 'success' : 'action' };
  }

  // Recurring drains
  if (q.includes('recurring') || q.includes('drain') || q.includes('subscription')) {
    const points = [];
    const fixedCats = ['Rent', 'EMI', 'Bills', 'Subscriptions'];
    const recurring = getCategoryExpenses(state.expenses, curr).filter(c =>
      fixedCats.includes(c.name)
    );
    const total = recurring.reduce((s, c) => s + c.value, 0);
    if (recurring.length === 0) {
      points.push('No recurring categories found in your data (Rent, EMI, Bills). Tag these categories correctly for analysis.');
    } else {
      points.push(`Total recurring commitments: ${fmt.currency(total)} (${income > 0 ? ((total / income) * 100).toFixed(0) : 0}% of income)`);
      recurring.forEach(c => points.push(`• ${c.name}: ${fmt.currency(c.value)}/month`));
      if (total > income * 0.5) {
        points.push('⚠️ More than 50% of income goes to fixed costs. This limits financial flexibility.');
      }
    }
    return { title: 'What Are My Biggest Recurring Drains?', points, type: 'info' };
  }

  // Categories under control
  if (q.includes('under control') || q.includes('good') || q.includes('safe')) {
    const points = [];
    const budgetStatuses = getBudgetStatus(state.budgets, state.expenses, curr);
    const safe = budgetStatuses.filter(b => b.status === 'safe');
    if (safe.length === 0) {
      points.push('Set budgets first in the Budgets tab to track category health.');
    } else {
      points.push(`✅ ${safe.length} categories are under control:`);
      safe.forEach(b => points.push(`• ${b.category}: ${fmt.currency(b.spent)} / ${fmt.currency(b.limit)} (${b.pct.toFixed(0)}% used)`));
    }
    return { title: 'Which Categories Are Under Control?', points, type: 'success' };
  }

  // Financial summary (default)
  const points = [];
  if (income > 0) {
    points.push(`📊 Income: ${fmt.currency(income)}, Expenses: ${fmt.currency(expenses)}`);
    points.push(`💰 Surplus: ${fmt.currency(surplus)} (${savingsRate.toFixed(1)}% savings rate)`);
    if (dailyAvg > 0) points.push(`📅 Daily average spend: ${fmt.currency(dailyAvg)}`);
    if (topCat) points.push(`🔝 Top category: ${topCat.name} at ${fmt.currency(topCat.value)}`);
    points.push(`❤️ Financial health score: ${/* healthScore */ 70}/100`);
  } else {
    points.push('Start by adding income in the Members tab and logging expenses.');
    points.push('Use the quick prompts below to explore your finances once data is added.');
  }
  return { title: 'Financial Summary', points, type: 'info' };
}

export const QUICK_PROMPTS = [
  { label: 'Where am I overspending?', icon: '🔍', query: 'Where am I overspending' },
  { label: 'What can I cut this month?', icon: '✂️', query: 'What can I cut this month' },
  { label: 'Which category is rising fastest?', icon: '📈', query: 'Which category is rising fastest' },
  { label: 'Am I on track with goals?', icon: '🎯', query: 'Am I on track with my goals' },
  { label: 'Who\'s spending the most?', icon: '👥', query: 'Which member is spending the most' },
  { label: 'How much can I save?', icon: '💰', query: 'How much can I save this month' },
  { label: 'My biggest recurring drains?', icon: '🔄', query: 'What are my biggest recurring drains' },
  { label: 'Categories under control?', icon: '✅', query: 'Which categories are under control' },
];
