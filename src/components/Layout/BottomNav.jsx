import { LayoutDashboard, CreditCard, BarChart3, Target, MoreHorizontal, TrendingUp, Search, PieChart, Settings } from 'lucide-react';

const PRIMARY_NAV = [
  { id:'dashboard', label:'Home', icon:LayoutDashboard },
  { id:'expenses', label:'Expenses', icon:CreditCard },
  { id:'insights', label:'Insights', icon:BarChart3 },
  { id:'goals', label:'Goals', icon:Target },
  { id:'more', label:'More', icon:MoreHorizontal },
];

const MORE_ITEMS = [
  { id:'invest', label:'Invest', icon:TrendingUp },
  { id:'auditor', label:'Auditor', icon:Search },
  { id:'budgets', label:'Budgets', icon:PieChart },
  { id:'settings', label:'Settings', icon:Settings },
];

export default function BottomNav({ activeTab, setActiveTab, showMore, setShowMore }) {
  const isMoreActive = MORE_ITEMS.some(i=>i.id===activeTab);

  return (
    <>
      {showMore && (
        <div className="fixed inset-0 z-40" onClick={()=>setShowMore(false)}>
          <div
            className="absolute bottom-20 left-3 right-3 rounded-2xl p-4 grid grid-cols-4 gap-3"
            style={{background:'var(--bg-elevated)',border:'1px solid var(--border-bright)',boxShadow:'0 -8px 40px rgba(0,0,0,0.5)',zIndex:41}}
            onClick={e=>e.stopPropagation()}
          >
            {MORE_ITEMS.map(item=>{
              const Icon=item.icon;
              const isActive=activeTab===item.id;
              return (
                <button
                  key={item.id}
                  onClick={()=>{setActiveTab(item.id);setShowMore(false);}}
                  className="flex flex-col items-center gap-1.5 p-3 rounded-xl transition-all"
                  style={{WebkitTapHighlightColor:'transparent',touchAction:'manipulation',background:isActive?'rgba(6,182,212,0.12)':'rgba(255,255,255,0.04)',border:isActive?'1px solid rgba(6,182,212,0.3)':'1px solid transparent'}}
                >
                  <Icon size={20} style={{color:isActive?'#22D3EE':'var(--text-secondary)'}}/>
                  <span className="text-xs font-semibold" style={{color:isActive?'#22D3EE':'var(--text-secondary)'}}>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <nav
        className="fixed bottom-0 left-0 right-0 z-50 flex items-center justify-around"
        style={{background:'rgba(10,15,28,0.97)',backdropFilter:'blur(20px)',WebkitBackdropFilter:'blur(20px)',borderTop:'1px solid var(--border)',paddingBottom:'max(12px,env(safe-area-inset-bottom))',paddingTop:'10px'}}
      >
        {PRIMARY_NAV.map(item=>{
          const Icon=item.icon;
          const isActive=item.id==='more'?(isMoreActive||showMore):activeTab===item.id;
          return (
            <button
              key={item.id}
              onClick={()=>{ if(item.id==='more'){setShowMore(!showMore);}else{setShowMore(false);setActiveTab(item.id);} }}
              className="flex flex-col items-center gap-1"
              style={{minWidth:56,padding:'2px 8px',WebkitTapHighlightColor:'transparent',touchAction:'manipulation',cursor:'pointer',background:'none',border:'none',outline:'none'}}
            >
              <div className="relative flex items-center justify-center w-8 h-8 rounded-xl transition-all" style={{background:isActive?'rgba(6,182,212,0.15)':'transparent'}}>
                <Icon size={20} style={{color:isActive?'#22D3EE':'var(--text-muted)'}}/>
              </div>
              <span style={{fontSize:10,fontWeight:600,color:isActive?'#22D3EE':'var(--text-muted)',fontFamily:'Manrope,sans-serif'}}>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
