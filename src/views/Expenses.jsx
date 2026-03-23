import { useState, useMemo } from 'react';
import { useApp } from '../store/AppContext.jsx';
import { Modal, Input, Select, Textarea, Button, EmptyState } from '../components/UI/index.jsx';
import { fmt, categoryColor, categoryEmoji, getCurrentMonthKey, getMonthKey } from '../utils/formatters.js';
import { DEFAULT_CATEGORIES } from '../store/storage.js';
import { Plus, Search, Edit2, Trash2, Filter } from 'lucide-react';

function ExpenseForm({ expense, onSave, onClose, categories }) {
  const today = new Date().toISOString().split('T')[0];
  const allCats = [...DEFAULT_CATEGORIES, ...categories].filter((c,i,a)=>a.indexOf(c)===i);
  const [form, setForm] = useState({
    amount: expense?.amount||'',
    category: expense?.category||'Food',
    date: expense?.date||today,
    merchant: expense?.merchant||'',
    notes: expense?.notes||'',
  });
  const [errors, setErrors] = useState({});
  const set = (k,v) => setForm(f=>({...f,[k]:v}));

  const validate = () => {
    const e={};
    if (!form.amount||isNaN(form.amount)||Number(form.amount)<=0) e.amount='Enter a valid amount';
    if (!form.date) e.date='Select a date';
    setErrors(e);
    return Object.keys(e).length===0;
  };

  const handleSubmit = () => {
    if (!validate()) return;
    onSave({...form,amount:Number(form.amount)});
    onClose();
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <Input label="Amount (₹)" type="number" inputMode="decimal" min="0" step="1" placeholder="0" value={form.amount} onChange={e=>set('amount',e.target.value)} error={errors.amount}/>
        <Input label="Date" type="date" value={form.date} max={today} onChange={e=>set('date',e.target.value)} error={errors.date}/>
      </div>
      <Select label="Category" value={form.category} onChange={e=>set('category',e.target.value)} options={allCats.map(c=>({value:c,label:c}))}/>
      <Input label="Merchant / Source" placeholder="e.g. Swiggy, BigBasket" value={form.merchant} onChange={e=>set('merchant',e.target.value)}/>
      <Textarea label="Notes (optional)" placeholder="Any notes..." value={form.notes} onChange={e=>set('notes',e.target.value)}/>
      <div className="flex gap-3 pt-1">
        <Button onClick={handleSubmit} className="flex-1">{expense?'Save Changes':'+ Add Expense'}</Button>
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
      </div>
    </div>
  );
}

export default function Expenses() {
  const { state, addExpense, updateExpense, deleteExpense } = useApp();
  const [showAdd, setShowAdd] = useState(false);
  const [editExpense, setEditExpense] = useState(null);
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterMonth, setFilterMonth] = useState('');
  const [sortBy, setSortBy] = useState('date');
  const [showFilters, setShowFilters] = useState(false);

  const customCats = state.settings?.customCategories||[];

  const months = useMemo(()=>{
    const set = new Set(state.expenses.map(e=>getMonthKey(e.date)));
    return Array.from(set).sort().reverse();
  },[state.expenses]);

  const filtered = useMemo(()=>{
    let arr=[...state.expenses];
    if (search) { const q=search.toLowerCase(); arr=arr.filter(e=>(e.merchant||'').toLowerCase().includes(q)||e.category.toLowerCase().includes(q)||(e.notes||'').toLowerCase().includes(q)); }
    if (filterCategory) arr=arr.filter(e=>e.category===filterCategory);
    if (filterMonth) arr=arr.filter(e=>getMonthKey(e.date)===filterMonth);
    arr.sort((a,b)=>{ if(sortBy==='date') return new Date(b.date)-new Date(a.date); if(sortBy==='amount') return b.amount-a.amount; return a.category.localeCompare(b.category); });
    return arr;
  },[state.expenses,search,filterCategory,filterMonth,sortBy]);

  const grouped = useMemo(()=>{
    const g={};
    filtered.forEach(e=>{ if(!g[e.date]) g[e.date]=[]; g[e.date].push(e); });
    return Object.entries(g).sort(([a],[b])=>new Date(b)-new Date(a));
  },[filtered]);

  const thisMonthTotal = state.expenses.filter(e=>getMonthKey(e.date)===getCurrentMonthKey()).reduce((s,e)=>s+e.amount,0);
  const totalFiltered = filtered.reduce((s,e)=>s+e.amount,0);

  const handleSave = (data) => {
    if (editExpense) updateExpense({...editExpense,...data});
    else addExpense(data);
  };

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="font-display font-bold text-2xl" style={{color:'var(--text-primary)'}}>Expenses</h1>
          <p className="text-sm" style={{color:'var(--text-muted)'}}>{filtered.length} transactions · {fmt.currency(totalFiltered,true)}</p>
        </div>
        <Button onClick={()=>{setEditExpense(null);setShowAdd(true);}}>
          <Plus size={15}/> Add
        </Button>
      </div>

      {/* Quick stats */}
      <div className="grid grid-cols-3 gap-3 mb-4">
        {[
          {label:'This Month',val:fmt.currency(thisMonthTotal,true),color:'#F43F5E'},
          {label:'Total Entries',val:state.expenses.length,color:'#06B6D4',isRaw:true},
          {label:'Avg per Entry',val:state.expenses.length>0?fmt.currency(state.expenses.reduce((s,e)=>s+e.amount,0)/state.expenses.length,true):'—',color:'#8B5CF6'},
        ].map((s,i)=>(
          <div key={i} className="card p-3 text-center">
            <p className="text-xs uppercase tracking-widest mb-1" style={{color:'var(--text-muted)'}}>{s.label}</p>
            <p className="stat-num text-base font-bold" style={{color:s.color}}>{s.isRaw?s.val:s.val}</p>
          </div>
        ))}
      </div>

      {/* Search + Filter */}
      <div className="card p-3 mb-4">
        <div className="flex gap-2 mb-0">
          <div className="flex-1 relative">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2" style={{color:'var(--text-muted)'}}/>
            <input className="form-input pl-8 text-sm" placeholder="Search..." value={search} onChange={e=>setSearch(e.target.value)}/>
          </div>
          <button
            className="btn btn-secondary btn-sm gap-1.5"
            style={{WebkitTapHighlightColor:'transparent',touchAction:'manipulation',borderColor:showFilters?'var(--cyan)':'var(--border)',color:showFilters?'var(--cyan)':'inherit'}}
            onClick={()=>setShowFilters(!showFilters)}
          >
            <Filter size={13}/> Filter
          </button>
        </div>
        {showFilters && (
          <div className="pt-3 mt-3 border-t space-y-3 animate-fade-in" style={{borderColor:'var(--border)'}}>
            <div className="grid grid-cols-2 gap-2">
              <select className="form-input text-sm" value={filterCategory} onChange={e=>setFilterCategory(e.target.value)}>
                <option value="">All Categories</option>
                {[...DEFAULT_CATEGORIES,...customCats].map(c=><option key={c} value={c}>{c}</option>)}
              </select>
              <select className="form-input text-sm" value={filterMonth} onChange={e=>setFilterMonth(e.target.value)}>
                <option value="">All Months</option>
                {months.map(m=><option key={m} value={m}>{m}</option>)}
              </select>
            </div>
            <div className="flex gap-2 items-center">
              <select className="form-input text-sm flex-1" value={sortBy} onChange={e=>setSortBy(e.target.value)}>
                <option value="date">Sort: Date</option>
                <option value="amount">Sort: Amount</option>
                <option value="category">Sort: Category</option>
              </select>
              {(filterCategory||filterMonth) && (
                <button className="text-xs font-bold" style={{color:'#FB7185',WebkitTapHighlightColor:'transparent'}} onClick={()=>{setFilterCategory('');setFilterMonth('');}}>
                  Clear ×
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* List */}
      {filtered.length===0 ? (
        <EmptyState icon="💸" title="No expenses found" desc={search||filterCategory?'Try clearing filters':'Add your first expense to get started'} action={<Button onClick={()=>setShowAdd(true)}>+ Add Expense</Button>}/>
      ) : (
        <div className="space-y-4">
          {grouped.map(([date,expenses])=>(
            <div key={date}>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-bold uppercase tracking-widest" style={{color:'var(--text-muted)'}}>{fmt.date(date)}</h3>
                <span className="text-xs stat-num" style={{color:'var(--text-secondary)'}}>{fmt.currency(expenses.reduce((s,e)=>s+e.amount,0))}</span>
              </div>
              <div className="card overflow-hidden">
                {expenses.map((e,idx)=>(
                  <div key={e.id} className="flex items-center gap-3 px-4 py-3 group" style={{borderBottom:idx<expenses.length-1?'1px solid rgba(255,255,255,0.04)':'none'}}>
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center text-lg flex-shrink-0" style={{background:`${categoryColor(e.category)}18`}}>
                      {categoryEmoji(e.category)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold truncate" style={{color:'var(--text-primary)'}}>{e.merchant||e.category}</p>
                      <span className="text-xs px-2 py-0.5 rounded-full" style={{background:`${categoryColor(e.category)}15`,color:categoryColor(e.category)}}>{e.category}</span>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className="text-sm font-bold stat-num" style={{color:'#FB7185'}}>-{fmt.currency(e.amount,true)}</span>
                      <div className="flex gap-1">
                        <button className="btn btn-secondary btn-xs p-1.5" style={{WebkitTapHighlightColor:'transparent',touchAction:'manipulation'}} onClick={()=>{setEditExpense(e);setShowAdd(true);}}>
                          <Edit2 size={12}/>
                        </button>
                        <button className="btn btn-danger btn-xs p-1.5" style={{WebkitTapHighlightColor:'transparent',touchAction:'manipulation'}} onClick={()=>deleteExpense(e.id)}>
                          <Trash2 size={12}/>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={showAdd} onClose={()=>{setShowAdd(false);setEditExpense(null);}} title={editExpense?'Edit Expense':'Add Expense'}>
        <ExpenseForm expense={editExpense} onSave={handleSave} onClose={()=>{setShowAdd(false);setEditExpense(null);}} categories={customCats}/>
      </Modal>
    </div>
  );
}
