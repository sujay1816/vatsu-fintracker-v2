import { format, parseISO, startOfMonth, endOfMonth, subMonths } from 'date-fns';

export const fmt = {
  currency: (n, compact=false) => {
    if (compact && Math.abs(n)>=100000) return `₹${(n/100000).toFixed(1)}L`;
    if (compact && Math.abs(n)>=1000) return `₹${(n/1000).toFixed(1)}K`;
    return new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(n);
  },
  percent: (n,d=1) => `${n.toFixed(d)}%`,
  date: (d) => format(typeof d==='string'?parseISO(d):d,'d MMM yyyy'),
  shortMonth: (d) => format(typeof d==='string'?parseISO(d):d,'MMM yy'),
  relative: (days) => {
    if (days<0) return `${Math.abs(days)}d ago`;
    if (days===0) return 'Today';
    if (days<30) return `${days}d left`;
    if (days<365) return `${Math.round(days/30)}mo left`;
    return `${(days/365).toFixed(1)}yr left`;
  },
};

export function getMonthKey(date) {
  const d = typeof date==='string'?parseISO(date):date;
  return format(d,'yyyy-MM');
}
export function getCurrentMonthKey() { return format(new Date(),'yyyy-MM'); }
export function getCurrentYearKey() { return format(new Date(),'yyyy'); }

export function getLast6Months() {
  const months=[];
  for (let i=5;i>=0;i--) months.push(format(subMonths(new Date(),i),'yyyy-MM'));
  return months;
}

export function categoryColor(cat) {
  const map = { food:'#F97316',groceries:'#22C55E',rent:'#8B5CF6',travel:'#06B6D4',fuel:'#EAB308',shopping:'#EC4899',bills:'#3B82F6',health:'#EF4444',emi:'#6366F1',education:'#14B8A6',entertainment:'#F59E0B',investments:'#10B981',miscellaneous:'#94A3B8' };
  return map[(cat||'').toLowerCase()]||'#94A3B8';
}
export function categoryEmoji(cat) {
  const map = { food:'🍽️',groceries:'🛒',rent:'🏠',travel:'✈️',fuel:'⛽',shopping:'🛍️',bills:'📋',health:'💊',emi:'🏦',education:'📚',entertainment:'🎬',investments:'📈',miscellaneous:'📦' };
  return map[(cat||'').toLowerCase()]||'💳';
}
export function healthScoreColor(s) {
  if (s>=80) return '#10B981';
  if (s>=60) return '#06B6D4';
  if (s>=40) return '#F59E0B';
  return '#F43F5E';
}
export function generateId() { return Math.random().toString(36).slice(2)+Date.now().toString(36); }
export function getLevelInfo(xp) {
  const levels=[
    {level:1,min:0,max:100,title:'Money Rookie',color:'#94A3B8'},
    {level:2,min:100,max:300,title:'Budget Starter',color:'#22C55E'},
    {level:3,min:300,max:700,title:'Finance Explorer',color:'#06B6D4'},
    {level:4,min:700,max:1500,title:'Savings Adept',color:'#8B5CF6'},
    {level:5,min:1500,max:3000,title:'Wealth Builder',color:'#F59E0B'},
    {level:6,min:3000,max:6000,title:'Finance Pro',color:'#F43F5E'},
    {level:7,min:6000,max:12000,title:'Money Master',color:'#EC4899'},
    {level:8,min:12000,max:Infinity,title:'Financial Legend',color:'#FFD700'},
  ];
  const info=levels.find(l=>xp>=l.min&&xp<l.max)||levels[levels.length-1];
  const progress=info.max===Infinity?100:((xp-info.min)/(info.max-info.min))*100;
  return {...info,progress,xpToNext:info.max===Infinity?0:info.max-xp};
}
