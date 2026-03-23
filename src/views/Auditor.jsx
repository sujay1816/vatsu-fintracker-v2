import { useState, useRef, useEffect } from 'react';
import { useApp } from '../store/AppContext.jsx';
import { runAuditorQuery, QUICK_PROMPTS } from '../utils/auditor.js';
import { Search, Sparkles, ChevronRight, Clock } from 'lucide-react';

function ResponseCard({ result }) {
  if (!result) return null;
  const typeStyles = {
    warning: { border: 'rgba(245,158,11,0.3)', bg: 'rgba(245,158,11,0.05)', accent: '#FCD34D' },
    danger: { border: 'rgba(244,63,94,0.3)', bg: 'rgba(244,63,94,0.05)', accent: '#FB7185' },
    success: { border: 'rgba(16,185,129,0.3)', bg: 'rgba(16,185,129,0.05)', accent: '#34D399' },
    action: { border: 'rgba(139,92,246,0.3)', bg: 'rgba(139,92,246,0.05)', accent: '#A78BFA' },
    trend: { border: 'rgba(6,182,212,0.3)', bg: 'rgba(6,182,212,0.05)', accent: '#22D3EE' },
    info: { border: 'rgba(6,182,212,0.2)', bg: 'rgba(6,182,212,0.04)', accent: '#22D3EE' },
  };
  const s = typeStyles[result.type] || typeStyles.info;

  const renderPoint = (point, i) => {
    // Bold text between **...**
    const parts = point.split(/\*\*(.*?)\*\*/g);
    return (
      <div key={i} className="flex items-start gap-2 text-sm py-2 border-b last:border-0" style={{ borderColor: 'rgba(255,255,255,0.05)', color: 'var(--text-secondary)' }}>
        <span className="flex-1 leading-relaxed">
          {parts.map((p, j) =>
            j % 2 === 1
              ? <strong key={j} style={{ color: 'var(--text-primary)' }}>{p}</strong>
              : p
          )}
        </span>
      </div>
    );
  };

  return (
    <div
      className="rounded-2xl overflow-hidden animate-slide-up"
      style={{ background: s.bg, border: `1px solid ${s.border}` }}
    >
      <div className="px-5 py-4 flex items-center gap-3" style={{ borderBottom: `1px solid ${s.border}` }}>
        <div className="w-2 h-2 rounded-full animate-pulse-glow" style={{ background: s.accent }} />
        <h3 className="font-display font-semibold text-base" style={{ color: s.accent }}>
          {result.title}
        </h3>
      </div>
      <div className="px-5 py-3">
        {result.points.map(renderPoint)}
      </div>
    </div>
  );
}

function HistoryItem({ item, onSelect }) {
  return (
    <button
      onClick={() => onSelect(item.query)}
      className="w-full text-left px-3 py-2 rounded-lg flex items-center gap-3 transition-colors hover:bg-white/5"
    >
      <Clock size={12} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
      <span className="text-sm truncate" style={{ color: 'var(--text-secondary)' }}>{item.query}</span>
    </button>
  );
}

export default function Auditor() {
  const { state } = useApp();
  const [query, setQuery] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState([]);
  const inputRef = useRef(null);

  const runQuery = (q) => {
    if (!q.trim()) return;
    setLoading(true);
    setQuery(q);
    setTimeout(() => {
      const res = runAuditorQuery(q, state);
      setResult(res);
      setLoading(false);
      setHistory(prev => [{ query: q, ts: Date.now() }, ...prev.filter(h => h.query !== q)].slice(0, 10));
    }, 400); // small delay for UX
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    runQuery(query);
  };

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  return (
    <div className="animate-fade-in max-w-3xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center gap-3 mb-2">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg, rgba(6,182,212,0.2), rgba(139,92,246,0.2))', border: '1px solid rgba(6,182,212,0.3)' }}
          >
            <Sparkles size={18} style={{ color: '#22D3EE' }} />
          </div>
          <div>
            <h1 className="font-display font-bold text-2xl" style={{ color: 'var(--text-primary)' }}>Financial Auditor</h1>
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Rule-based analysis of your finances — 100% offline</p>
          </div>
        </div>
      </div>

      {/* Search Input */}
      <form onSubmit={handleSubmit} className="mb-5">
        <div
          className="flex gap-3 p-2 rounded-2xl"
          style={{ background: 'var(--bg-card)', border: '1px solid var(--border-bright)' }}
        >
          <input
            ref={inputRef}
            className="flex-1 bg-transparent text-sm outline-none px-3"
            style={{ color: 'var(--text-primary)' }}
            placeholder="Ask about your finances... e.g. 'Where am I overspending?'"
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
          <button
            type="submit"
            className="btn btn-primary px-5 py-2.5 rounded-xl"
            disabled={loading || !query.trim()}
          >
            {loading ? (
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>Analyze <ChevronRight size={14} /></>
            )}
          </button>
        </div>
      </form>

      {/* Quick Prompts */}
      {!result && (
        <div className="mb-6">
          <p className="text-xs font-bold uppercase tracking-widest mb-3" style={{ color: 'var(--text-muted)' }}>
            Quick Prompts
          </p>
          <div className="grid grid-cols-2 gap-2">
            {QUICK_PROMPTS.map((p, i) => (
              <button
                key={i}
                onClick={() => runQuery(p.query)}
                className="flex items-center gap-3 p-3 rounded-xl text-left transition-all group"
                style={{
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border)',
                  animationDelay: `${i * 0.05}s`,
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.borderColor = 'rgba(6,182,212,0.3)';
                  e.currentTarget.style.background = 'rgba(6,182,212,0.05)';
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.borderColor = 'var(--border)';
                  e.currentTarget.style.background = 'var(--bg-card)';
                }}
              >
                <span className="text-xl">{p.icon}</span>
                <span className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                  {p.label}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="card p-8 text-center animate-fade-in">
          <div className="flex items-center justify-center gap-3 mb-3">
            <div className="w-5 h-5 border-2 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin" />
            <span className="text-sm font-semibold" style={{ color: 'var(--text-secondary)' }}>
              Analyzing your data...
            </span>
          </div>
        </div>
      )}

      {/* Result */}
      {result && !loading && (
        <div className="space-y-4">
          <ResponseCard result={result} />

          {/* Ask another */}
          <div className="flex items-center justify-between pt-2">
            <button
              className="text-sm font-semibold"
              style={{ color: 'var(--cyan)' }}
              onClick={() => { setResult(null); setQuery(''); inputRef.current?.focus(); }}
            >
              ← Ask another question
            </button>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Based on {state.expenses.length} expenses in your data
            </p>
          </div>

          {/* More quick prompts */}
          <div>
            <p className="text-xs font-bold uppercase tracking-widest mb-3" style={{ color: 'var(--text-muted)' }}>
              Try These Next
            </p>
            <div className="grid grid-cols-2 gap-2">
              {QUICK_PROMPTS.filter(p => p.query !== query).slice(0, 4).map((p, i) => (
                <button
                  key={i}
                  onClick={() => runQuery(p.query)}
                  className="flex items-center gap-3 p-3 rounded-xl text-left"
                  style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
                  onMouseEnter={e => {
                    e.currentTarget.style.borderColor = 'rgba(6,182,212,0.3)';
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.borderColor = 'var(--border)';
                  }}
                >
                  <span>{p.icon}</span>
                  <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>{p.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* History */}
      {history.length > 0 && !result && (
        <div>
          <p className="text-xs font-bold uppercase tracking-widest mb-2" style={{ color: 'var(--text-muted)' }}>
            Recent Queries
          </p>
          <div className="card p-2">
            {history.map((h, i) => (
              <HistoryItem key={i} item={h} onSelect={(q) => runQuery(q)} />
            ))}
          </div>
        </div>
      )}

      {/* Info footer */}
      <div
        className="mt-8 p-4 rounded-xl flex items-start gap-3"
        style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)' }}
      >
        <span className="text-lg flex-shrink-0">🔒</span>
        <div>
          <p className="text-xs font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
            100% Private & Offline
          </p>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            The Auditor runs entirely in your browser using rule-based logic. No data is sent to any server. All analysis is derived from your locally-stored financial data only.
          </p>
        </div>
      </div>
    </div>
  );
}
