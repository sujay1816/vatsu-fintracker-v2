import { useApp } from '../../store/AppContext.jsx';
import { getLevelInfo, fmt } from '../../utils/formatters.js';
import { LayoutDashboard, CreditCard, BarChart3, TrendingUp, Target, Search, PieChart, Settings, ChevronRight, Flame, Zap } from 'lucide-react';

const NAV_ITEMS = [
  { id:'dashboard', label:'Dashboard', icon:LayoutDashboard },
  { id:'expenses', label:'Expenses', icon:CreditCard },
  { id:'insights', label:'Insights', icon:BarChart3 },
  { id:'invest', label:'Invest', icon:TrendingUp },
  { id:'goals', label:'Goals', icon:Target },
  { id:'auditor', label:'Auditor', icon:Search },
  { id:'budgets', label:'Budgets', icon:PieChart },
  { id:'settings', label:'Settings', icon:Settings },
];

export default function Sidebar({ activeTab, setActiveTab }) {
  const { state } = useApp();
  const levelInfo = getLevelInfo(state.xp||0);

  return (
    <aside className="fixed left-0 top-0 h-full w-56 flex flex-col z-30 border-r" style={{background:'var(--bg-surface)',borderColor:'var(--border)'}}>
      <div className="px-4 py-5 border-b" style={{borderColor:'var(--border)'}}>
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold" style={{background:'linear-gradient(135deg,#0891B2,#8B5CF6)',color:'white'}}>₹</div>
          <div>
            <p className="font-display font-bold text-sm" style={{color:'var(--text-primary)'}}>FinTrack</p>
            <p className="text-xs" style={{color:'var(--text-muted)'}}>Personal Finance</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 px-3 py-3 overflow-y-auto space-y-0.5">
        {NAV_ITEMS.map(item=>{
          const Icon=item.icon;
          const isActive=activeTab===item.id;
          return (
            <button key={item.id} onClick={()=>setActiveTab(item.id)} className={`nav-item w-full text-left ${isActive?'active':''}`}>
              <Icon size={16} className="nav-icon flex-shrink-0"/>
              <span className="flex-1">{item.label}</span>
              {isActive && <ChevronRight size={12} style={{color:'var(--cyan)'}}/>}
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t" style={{borderColor:'var(--border)'}}>
        {(state.logStreak||0) > 0 && (
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg mb-2" style={{background:'rgba(245,158,11,0.08)',border:'1px solid rgba(245,158,11,0.15)'}}>
            <Flame size={14} style={{color:'#F59E0B'}}/>
            <span className="text-xs font-semibold" style={{color:'#FCD34D'}}>{state.logStreak} day streak</span>
          </div>
        )}
        <div className="p-3 rounded-xl" style={{background:'var(--bg-elevated)',border:'1px solid var(--border)'}}>
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5">
              <Zap size={12} style={{color:levelInfo.color}}/>
              <span className="text-xs font-bold" style={{color:levelInfo.color}}>Lv.{levelInfo.level}</span>
            </div>
            <span className="text-xs" style={{color:'var(--text-muted)'}}>{state.xp||0} XP</span>
          </div>
          <p className="text-xs font-semibold mb-2" style={{color:'var(--text-secondary)'}}>{levelInfo.title}</p>
          <div className="progress-bar">
            <div className="progress-fill" style={{width:`${levelInfo.progress}%`,background:`linear-gradient(90deg,${levelInfo.color}80,${levelInfo.color})`}}/>
          </div>
        </div>
      </div>
    </aside>
  );
}
