import { useState, useRef } from 'react';
import { useApp } from '../store/AppContext.jsx';
import { Modal, Input, Select, Button } from '../components/UI/index.jsx';
import { fmt, getLevelInfo, getCurrentMonthKey } from '../utils/formatters.js';
import { getMonthlyIncome, getMonthlyExpenses } from '../utils/calculations.js';
import { exportState, importState, clearState, loadState, DEFAULT_CATEGORIES } from '../store/storage.js';
import { Download, Upload, RotateCcw, Plus, Zap, Trophy, Flame, Trash2 } from 'lucide-react';

function IncomeRow({ inc, onDelete }) {
  return (
    <div className="flex items-center justify-between py-3 border-b last:border-0" style={{borderColor:'rgba(255,255,255,0.05)'}}>
      <div>
        <p className="text-sm font-semibold" style={{color:'var(--text-primary)'}}>{inc.month}</p>
        <p className="text-xs" style={{color:'var(--text-muted)'}}>{inc.source}</p>
      </div>
      <div className="flex items-center gap-3">
        <span className="stat-num font-bold" style={{color:'#10B981'}}>{fmt.currency(inc.amount,true)}</span>
        <button className="btn btn-danger btn-xs p-1.5" style={{WebkitTapHighlightColor:'transparent',touchAction:'manipulation'}} onClick={()=>onDelete(inc.id)}>
          <Trash2 size={11}/>
        </button>
      </div>
    </div>
  );
}

function SetIncomeModal({ onSave, onClose }) {
  const currentMonth = getCurrentMonthKey();
  const SOURCES = ['Salary','Freelance','Business','Investment Returns','Rental','Pension','Other'];
  const [form, setForm] = useState({ amount:'', source:'Salary', month:currentMonth });
  return (
    <div className="space-y-4">
      <Input label="Monthly Income (₹)" type="number" inputMode="decimal" min="0" placeholder="e.g. 50000" value={form.amount} onChange={e=>setForm(f=>({...f,amount:e.target.value}))}/>
      <Select label="Source" value={form.source} onChange={e=>setForm(f=>({...f,source:e.target.value}))} options={SOURCES.map(s=>({value:s,label:s}))}/>
      <Input label="Month" type="month" value={form.month} onChange={e=>setForm(f=>({...f,month:e.target.value}))}/>
      <div className="flex gap-3 pt-1">
        <Button onClick={()=>{ if(form.amount>0){onSave({month:form.month,amount:Number(form.amount),source:form.source});onClose();}}} className="flex-1">Save Income</Button>
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
      </div>
    </div>
  );
}

export default function Settings() {
  const { state, setIncome, deleteIncome, updateProfile, updateSettings, addCustomCategory, resetAll, earnBadge } = useApp();
  const [showIncome, setShowIncome] = useState(false);
  const [showReset, setShowReset] = useState(false);
  const [newCat, setNewCat] = useState('');
  const [importError, setImportError] = useState('');
  const fileRef = useRef(null);
  const levelInfo = getLevelInfo(state.xp||0);

  const currentMonth = getCurrentMonthKey();
  const monthIncome = getMonthlyIncome(state.incomes, currentMonth);
  const monthExpenses = getMonthlyExpenses(state.expenses, currentMonth);
  const surplus = monthIncome - monthExpenses;

  const sortedIncomes = [...state.incomes].sort((a,b)=>b.month.localeCompare(a.month));

  const allBadges = [
    {id:'🎯',name:'Goal Setter',desc:'Created first goal'},
    {id:'💰',name:'First Savings',desc:'Saved money this month'},
    {id:'🔥',name:'Week Streak',desc:'7-day logging streak'},
    {id:'🏆',name:'Budget Master',desc:'Stayed within all budgets'},
    {id:'⭐',name:'Savings Sprint',desc:'Achieved 20% savings rate'},
    {id:'💎',name:'Budget Keeper',desc:'Budget Keeper challenge'},
    {id:'🏅',name:'Daily Logger',desc:'Daily Logger challenge'},
  ];
  const earnedBadges = state.badges||[];

  const handleImport = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try { resetAll(importState(ev.target.result)); setImportError(''); }
      catch { setImportError('Invalid backup file.'); }
    };
    reader.readAsText(file);
    e.target.value='';
  };

  return (
    <div className="animate-fade-in space-y-5 pb-4">
      <div>
        <h1 className="font-display font-bold text-2xl" style={{color:'var(--text-primary)'}}>Settings</h1>
        <p className="text-sm" style={{color:'var(--text-muted)'}}>Profile, income & preferences</p>
      </div>

      {/* Profile */}
      <div className="card p-4">
        <h3 className="font-display font-semibold text-sm mb-3" style={{color:'var(--text-primary)'}}>👤 Profile</h3>
        <Input label="Your Name" value={state.profile?.name||'You'} onChange={e=>updateProfile({name:e.target.value})} placeholder="Your name"/>
      </div>

      {/* Income Management */}
      <div className="card p-4">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-display font-semibold text-sm" style={{color:'var(--text-primary)'}}>💵 Income</h3>
            <p className="text-xs mt-0.5" style={{color:'var(--text-muted)'}}>This month: <span className="font-bold" style={{color:'#10B981'}}>{fmt.currency(monthIncome,true)}</span></p>
          </div>
          <Button size="sm" onClick={()=>setShowIncome(true)}><Plus size={13}/> Set Income</Button>
        </div>

        {/* This month summary */}
        {monthIncome > 0 && (
          <div className="grid grid-cols-3 gap-2 mb-4">
            {[
              {label:'Income',val:fmt.currency(monthIncome,true),color:'#10B981'},
              {label:'Expenses',val:fmt.currency(monthExpenses,true),color:'#F43F5E'},
              {label:'Surplus',val:fmt.currency(surplus,true),color:surplus>=0?'#22D3EE':'#F43F5E'},
            ].map((s,i)=>(
              <div key={i} className="p-3 rounded-xl text-center" style={{background:'var(--bg-elevated)'}}>
                <p className="text-xs mb-1" style={{color:'var(--text-muted)'}}>{s.label}</p>
                <p className="stat-num text-sm font-bold" style={{color:s.color}}>{s.val}</p>
              </div>
            ))}
          </div>
        )}

        {sortedIncomes.length===0 ? (
          <div className="text-center py-6">
            <div className="text-3xl mb-2">💵</div>
            <p className="text-sm font-semibold mb-1" style={{color:'var(--text-primary)'}}>No income added yet</p>
            <p className="text-xs mb-3" style={{color:'var(--text-muted)'}}>Add your monthly income to unlock financial analytics</p>
            <Button size="sm" onClick={()=>setShowIncome(true)}>+ Set This Month's Income</Button>
          </div>
        ) : (
          <div>
            {sortedIncomes.slice(0,6).map(inc=><IncomeRow key={inc.id} inc={inc} onDelete={deleteIncome}/>)}
          </div>
        )}
      </div>

      {/* Level / XP */}
      <div className="card p-4" style={{background:'linear-gradient(135deg,rgba(6,182,212,0.06),rgba(139,92,246,0.04))'}}>
        <div className="flex items-center gap-3 mb-3">
          <div className="w-11 h-11 rounded-xl flex items-center justify-center" style={{background:`${levelInfo.color}20`,border:`2px solid ${levelInfo.color}40`}}>
            <Zap size={18} style={{color:levelInfo.color}}/>
          </div>
          <div className="flex-1">
            <p className="font-display font-bold text-sm" style={{color:levelInfo.color}}>Level {levelInfo.level} — {levelInfo.title}</p>
            <p className="text-xs" style={{color:'var(--text-muted)'}}>{state.xp||0} XP · {state.logStreak||0} day streak 🔥</p>
          </div>
          <p className="stat-num text-xl font-bold" style={{color:levelInfo.color}}>{state.xp||0}</p>
        </div>
        <div className="progress-bar" style={{height:8}}>
          <div className="progress-fill" style={{width:`${levelInfo.progress}%`,background:`linear-gradient(90deg,${levelInfo.color}60,${levelInfo.color})`}}/>
        </div>
        {levelInfo.xpToNext>0 && <p className="text-xs mt-1.5" style={{color:'var(--text-muted)'}}>{levelInfo.xpToNext} XP to Level {levelInfo.level+1}</p>}
      </div>

      {/* Badges */}
      <div className="card p-4">
        <div className="flex items-center gap-2 mb-3">
          <Trophy size={15} style={{color:'#F59E0B'}}/>
          <h3 className="font-display font-semibold text-sm" style={{color:'var(--text-primary)'}}>Badges — {earnedBadges.length}/{allBadges.length}</h3>
        </div>
        <div className="flex flex-wrap gap-2">
          {allBadges.map(b=>{
            const earned=earnedBadges.includes(b.id);
            return (
              <div key={b.id} className="flex flex-col items-center gap-1 p-2 rounded-xl text-center w-16" style={{background:earned?'rgba(245,158,11,0.08)':'rgba(255,255,255,0.03)',border:earned?'1px solid rgba(245,158,11,0.3)':'1px solid var(--border)',opacity:earned?1:0.4}}>
                <span className="text-xl">{b.id}</span>
                <p className="text-xs font-semibold leading-tight" style={{color:earned?'#FCD34D':'var(--text-muted)',fontSize:9}}>{b.name}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Challenges */}
      <div className="card p-4">
        <div className="flex items-center gap-2 mb-3">
          <Flame size={15} style={{color:'#F59E0B'}}/>
          <h3 className="font-display font-semibold text-sm" style={{color:'var(--text-primary)'}}>Challenges</h3>
        </div>
        <div className="space-y-2">
          {(state.challenges||[]).map(ch=>{
            const pct=Math.min(100,(ch.progress/ch.target)*100);
            return (
              <div key={ch.id} className="p-3 rounded-xl" style={{background:ch.completed?'rgba(16,185,129,0.06)':'var(--bg-elevated)',border:`1px solid ${ch.completed?'rgba(16,185,129,0.3)':'var(--border)'}`}}>
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-lg">{ch.icon}</span>
                  <div className="flex-1">
                    <p className="text-sm font-semibold" style={{color:'var(--text-primary)'}}>{ch.name}</p>
                    <p className="text-xs" style={{color:'var(--text-muted)'}}>{ch.desc}</p>
                  </div>
                  {ch.completed && <span className="text-lg">{ch.badge}</span>}
                  {!ch.completed && <span className="text-xs font-semibold" style={{color:'var(--text-muted)'}}>{ch.progress}/{ch.target}</span>}
                </div>
                <div className="progress-bar"><div className="progress-fill" style={{width:`${pct}%`,background:ch.completed?'#10B981':'linear-gradient(90deg,#06B6D4,#8B5CF6)'}}/></div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Custom Categories */}
      <div className="card p-4">
        <h3 className="font-display font-semibold text-sm mb-3" style={{color:'var(--text-primary)'}}>Custom Categories</h3>
        <div className="flex gap-2 mb-3">
          <input className="form-input flex-1 text-sm" placeholder="e.g. Subscriptions, Pet" value={newCat} onChange={e=>setNewCat(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&newCat.trim()){addCustomCategory(newCat.trim());setNewCat('');}}}/>
          <Button size="sm" onClick={()=>{if(newCat.trim()){addCustomCategory(newCat.trim());setNewCat('');}}}>
            <Plus size={13}/>
          </Button>
        </div>
        {(state.settings?.customCategories||[]).length>0 && (
          <div className="flex flex-wrap gap-2">
            {state.settings.customCategories.map(cat=>(
              <span key={cat} className="text-xs px-3 py-1 rounded-full font-semibold" style={{background:'rgba(6,182,212,0.1)',border:'1px solid rgba(6,182,212,0.25)',color:'#22D3EE'}}>{cat}</span>
            ))}
          </div>
        )}
      </div>

      {/* Data Management */}
      <div className="card p-4">
        <h3 className="font-display font-semibold text-sm mb-3" style={{color:'var(--text-primary)'}}>Data Management</h3>
        <div className="grid grid-cols-3 gap-2 mb-4">
          {[{label:'Expenses',val:state.expenses.length},{label:'Incomes',val:state.incomes.length},{label:'Goals',val:state.goals.length}].map((s,i)=>(
            <div key={i} className="p-3 rounded-xl text-center" style={{background:'var(--bg-elevated)'}}>
              <p className="stat-num text-lg font-bold" style={{color:'var(--text-primary)'}}>{s.val}</p>
              <p className="text-xs" style={{color:'var(--text-muted)'}}>{s.label}</p>
            </div>
          ))}
        </div>
        <div className="flex gap-2 mb-3">
          <Button variant="secondary" className="flex-1" onClick={()=>exportState(state)}><Download size={13}/> Export</Button>
          <Button variant="secondary" className="flex-1" onClick={()=>fileRef.current?.click()}><Upload size={13}/> Import</Button>
          <input ref={fileRef} type="file" accept=".json" className="hidden" onChange={handleImport}/>
        </div>
        {importError && <p className="text-xs mb-3" style={{color:'#FB7185'}}>{importError}</p>}
        <div className="p-3 rounded-xl" style={{background:'rgba(244,63,94,0.06)',border:'1px solid rgba(244,63,94,0.2)'}}>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-semibold text-sm" style={{color:'#FB7185'}}>Reset All Data</p>
              <p className="text-xs mt-0.5" style={{color:'var(--text-muted)'}}>Permanently deletes everything.</p>
            </div>
            <Button variant="danger" size="sm" onClick={()=>setShowReset(true)}><RotateCcw size={12}/></Button>
          </div>
        </div>
      </div>

      {/* About */}
      <div className="card p-4">
        <p className="text-xs" style={{color:'var(--text-muted)'}}>FinTrack v1.0 · 100% offline · React + Vite · All data stays on your device 🔒</p>
      </div>

      <Modal open={showIncome} onClose={()=>setShowIncome(false)} title="Set Monthly Income">
        <SetIncomeModal onSave={setIncome} onClose={()=>setShowIncome(false)}/>
      </Modal>

      <Modal open={showReset} onClose={()=>setShowReset(false)} title="Confirm Reset">
        <div className="space-y-4 text-center">
          <div className="text-5xl">⚠️</div>
          <p className="font-semibold" style={{color:'var(--text-primary)'}}>Delete all {state.expenses.length} expenses and all data?</p>
          <p className="text-sm" style={{color:'var(--text-secondary)'}}>This cannot be undone.</p>
          <div className="flex gap-3">
            <Button variant="danger" className="flex-1" onClick={()=>{clearState();resetAll(loadState());setShowReset(false);}}>Yes, Delete</Button>
            <Button variant="secondary" onClick={()=>setShowReset(false)}>Cancel</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
