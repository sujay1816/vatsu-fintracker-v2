import { useState, useEffect, useRef } from 'react';
import { X } from 'lucide-react';

export function Modal({ open, onClose, title, children, size='md' }) {
  useEffect(() => {
    if (open) document.body.style.overflow='hidden';
    return () => { document.body.style.overflow=''; };
  }, [open]);
  if (!open) return null;
  const isMobile = window.innerWidth < 1024;
  const sizes = { sm:'max-w-sm', md:'max-w-md', lg:'max-w-lg', xl:'max-w-2xl' };
  return (
    <div
      className="fixed inset-0 flex items-end lg:items-center justify-center lg:p-4 modal-backdrop"
      style={{ zIndex: 9999 }}
      onClick={onClose}
    >
      <div
        className={`w-full ${sizes[size]}`}
        style={{
          background:'var(--bg-elevated)',
          border:'1px solid var(--border-bright)',
          borderRadius: isMobile ? '20px 20px 0 0' : '14px',
          maxHeight: isMobile ? '92vh' : '85vh',
          overflowY:'auto',
          animation:'slideUp 0.3s ease-out',
          zIndex:9999,
        }}
        onClick={e=>e.stopPropagation()}
      >
        {isMobile && (
          <div className="flex justify-center pt-3 pb-1">
            <div className="w-10 h-1 rounded-full" style={{background:'rgba(255,255,255,0.25)'}}/>
          </div>
        )}
        <div className="flex items-center justify-between px-5 py-4 border-b" style={{borderColor:'var(--border)'}}>
          <h3 className="font-display font-semibold text-base" style={{color:'var(--text-primary)'}}>{title}</h3>
          <button
            onClick={onClose}
            style={{
              width:32,height:32,borderRadius:8,display:'flex',alignItems:'center',justifyContent:'center',
              background:'rgba(255,255,255,0.08)',border:'1px solid var(--border)',cursor:'pointer',
              WebkitTapHighlightColor:'transparent',touchAction:'manipulation',
            }}
          >
            <X size={14} style={{color:'var(--text-secondary)'}}/>
          </button>
        </div>
        <div className="px-5 pb-8 pt-4">{children}</div>
      </div>
    </div>
  );
}

export function Input({ label, error, className='', ...props }) {
  return (
    <div className={className}>
      {label && <label className="form-label">{label}</label>}
      <input className="form-input" {...props}/>
      {error && <p className="text-xs mt-1" style={{color:'var(--rose)'}}>{error}</p>}
    </div>
  );
}

export function Select({ label, error, options=[], className='', ...props }) {
  return (
    <div className={className}>
      {label && <label className="form-label">{label}</label>}
      <select className="form-input" style={{cursor:'pointer'}} {...props}>
        {options.map(opt=>(
          <option key={opt.value??opt} value={opt.value??opt}>{opt.label??opt}</option>
        ))}
      </select>
      {error && <p className="text-xs mt-1" style={{color:'var(--rose)'}}>{error}</p>}
    </div>
  );
}

export function Textarea({ label, className='', ...props }) {
  return (
    <div className={className}>
      {label && <label className="form-label">{label}</label>}
      <textarea className="form-input resize-none" rows={3} {...props}/>
    </div>
  );
}

export function Button({ variant='primary', size='md', children, className='', style={}, ...props }) {
  const variants = { primary:'btn-primary', secondary:'btn-secondary', danger:'btn-danger' };
  const sizes = { sm:'btn-sm', md:'', xs:'btn-xs' };
  return (
    <button
      className={`btn ${variants[variant]} ${sizes[size]} ${className}`}
      style={{ WebkitTapHighlightColor:'transparent', touchAction:'manipulation', ...style }}
      {...props}
    >
      {children}
    </button>
  );
}

export function ProgressRing({ pct=0, size=80, stroke=6, color='#06B6D4', bg='rgba(255,255,255,0.07)', children }) {
  const r=(size-stroke)/2;
  const circ=2*Math.PI*r;
  const offset=circ-(Math.min(pct,100)/100)*circ;
  return (
    <div className="relative inline-flex items-center justify-center" style={{width:size,height:size}}>
      <svg width={size} height={size} style={{transform:'rotate(-90deg)'}}>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={bg} strokeWidth={stroke}/>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={stroke}
          strokeDasharray={circ} strokeDashoffset={offset} strokeLinecap="round"
          style={{transition:'stroke-dashoffset 0.8s ease'}}/>
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">{children}</div>
    </div>
  );
}

export function StatCard({ label, value, sub, icon, color='#06B6D4', trend, trendPositive, className='', onClick }) {
  return (
    <div
      className={`metric-card ${onClick?'cursor-pointer':''} ${className}`}
      onClick={onClick}
      style={{ WebkitTapHighlightColor:'transparent' }}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="w-9 h-9 rounded-lg flex items-center justify-center text-base"
          style={{background:`${color}18`,color}}>
          {icon}
        </div>
        {trend!==undefined && (
          <span className="text-xs font-semibold"
            style={{color:trendPositive?(trend>0?'#10B981':'#F43F5E'):(trend>0?'#F43F5E':'#10B981')}}>
            {trend>0?'↑':'↓'} {Math.abs(trend).toFixed(1)}%
          </span>
        )}
      </div>
      <p className="text-xs font-semibold uppercase tracking-widest mb-1" style={{color:'var(--text-muted)'}}>{label}</p>
      <p className="stat-num text-xl font-semibold" style={{color:'var(--text-primary)'}}>{value}</p>
      {sub && <p className="text-xs mt-1" style={{color:'var(--text-secondary)'}}>{sub}</p>}
    </div>
  );
}

export function EmptyState({ icon, title, desc, action }) {
  return (
    <div className="empty-state">
      <div className="text-5xl mb-4 opacity-40">{icon}</div>
      <h3 className="font-display font-semibold text-base mb-2" style={{color:'var(--text-primary)'}}>{title}</h3>
      <p className="text-sm mb-5 max-w-xs" style={{color:'var(--text-muted)'}}>{desc}</p>
      {action}
    </div>
  );
}

export function SegmentedControl({ options, value, onChange }) {
  return (
    <div className="inline-flex rounded-lg p-1 gap-1" style={{background:'rgba(255,255,255,0.05)',border:'1px solid var(--border)'}}>
      {options.map(opt=>(
        <button key={opt.value} onClick={()=>onChange(opt.value)}
          className="px-3 py-1.5 rounded-md text-xs font-semibold transition-all"
          style={{
            WebkitTapHighlightColor:'transparent', touchAction:'manipulation',
            background:value===opt.value?'rgba(6,182,212,0.15)':'transparent',
            color:value===opt.value?'#22D3EE':'var(--text-secondary)',
            border:value===opt.value?'1px solid rgba(6,182,212,0.25)':'1px solid transparent',
          }}>
          {opt.label}
        </button>
      ))}
    </div>
  );
}

export function SectionHeader({ title, sub, action }) {
  return (
    <div className="flex items-center justify-between mb-5">
      <div>
        <h2 className="font-display font-semibold text-base" style={{color:'var(--text-primary)'}}>{title}</h2>
        {sub && <p className="text-xs mt-0.5" style={{color:'var(--text-muted)'}}>{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function Dot({ color }) {
  return <span className="inline-block w-2.5 h-2.5 rounded-full flex-shrink-0" style={{background:color}}/>;
}

export function MiniSparkline({ data=[], color='#06B6D4', height=32 }) {
  if (data.length < 2) return null;
  const max = Math.max(...data, 1);
  const w = 60, h = height;
  const pts = data.map((v,i) => `${(i/(data.length-1))*w},${h-(v/max)*h}`).join(' ');
  return (
    <svg width={w} height={h} style={{overflow:'visible'}}>
      <defs>
        <linearGradient id={`sg-${color.replace('#','')}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.3"/>
          <stop offset="100%" stopColor={color} stopOpacity="0"/>
        </linearGradient>
      </defs>
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}
