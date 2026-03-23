import { useState, useEffect } from 'react';
import { AppProvider } from './store/AppContext.jsx';
import Sidebar from './components/Layout/Sidebar.jsx';
import BottomNav from './components/Layout/BottomNav.jsx';
import MobileHeader from './components/Layout/MobileHeader.jsx';
import Dashboard from './views/Dashboard.jsx';
import Expenses from './views/Expenses.jsx';
import Insights from './views/Insights.jsx';
import Invest from './views/Invest.jsx';
import Goals from './views/Goals.jsx';
import Auditor from './views/Auditor.jsx';
import Budgets from './views/Budgets.jsx';
import Settings from './views/Settings.jsx';

function useIsMobile() {
  const [isMobile, setIsMobile] = useState(()=>window.innerWidth<1024);
  useEffect(()=>{
    const h=()=>setIsMobile(window.innerWidth<1024);
    window.addEventListener('resize',h);
    return ()=>window.removeEventListener('resize',h);
  },[]);
  return isMobile;
}

function AppContent() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [showMore, setShowMore] = useState(false);
  const isMobile = useIsMobile();

  const views = {
    dashboard: <Dashboard setActiveTab={setActiveTab}/>,
    expenses: <Expenses/>,
    insights: <Insights/>,
    invest: <Invest/>,
    goals: <Goals/>,
    auditor: <Auditor/>,
    budgets: <Budgets/>,
    settings: <Settings/>,
  };

  if (isMobile) {
    return (
      <div className="min-h-screen" style={{background:'var(--bg-base)'}}>
        <MobileHeader activeTab={activeTab}/>
        <main className="px-4" style={{paddingTop:64,paddingBottom:88}}>
          {views[activeTab]||views.dashboard}
        </main>
        <BottomNav activeTab={activeTab} setActiveTab={setActiveTab} showMore={showMore} setShowMore={setShowMore}/>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen" style={{background:'var(--bg-base)'}}>
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab}/>
      <main className="flex-1 ml-56 min-h-screen">
        <div className="max-w-6xl mx-auto px-6 py-7">
          {views[activeTab]||views.dashboard}
        </div>
      </main>
    </div>
  );
}

export default function App() {
  return <AppProvider><AppContent/></AppProvider>;
}
