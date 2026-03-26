import React, { useState } from 'react';
import { Activity, Menu, X, CheckSquare, Zap, Sigma, RefreshCw, BarChart2, Hash, BookOpen } from 'lucide-react';

const POINTS = [
  { id: 1, title: 'تحويل الإشارات', engTitle: 'Signal Transformation', icon: RefreshCw },
  { id: 2, title: 'الزوجي والفردي', engTitle: 'Odd/Even Decomposition', icon: CheckSquare },
  { id: 3, title: 'الإشارات الأساسية', engTitle: 'Basic Signals', icon: Activity },
  { id: 4, title: 'الدوال الأسية', engTitle: 'Complex Exponentials', icon: Zap },
  { id: 5, title: 'الطاقة والقدرة', engTitle: 'Energy & Power', icon: Sigma },
  { id: 6, title: 'الالتفاف', engTitle: 'Convolution', icon: BarChart2 },
  { id: 7, title: 'تحويل فورييه', engTitle: 'Fourier Transform', icon: Activity },
  { id: 8, title: 'أخذ العينات', engTitle: 'Sampling & Aliasing', icon: Hash },
  { id: 9, title: 'تحويل Z و DFT', engTitle: 'Z-Transform / DFT', icon: Hash },
  { id: 10, title: 'التقرير النهائي', engTitle: 'Integration Report', icon: BookOpen },
];

interface LayoutProps {
  children: React.ReactNode;
  activePoint: number;
  setActivePoint: (id: number) => void;
}

export function Layout({ children, activePoint, setActivePoint }: LayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="flex flex-col bg-background font-arabic" style={{ minHeight: '100dvh' }} dir="rtl">

      {/* ── Header ── */}
      <header className="bg-white border-b border-border shadow-sm sticky top-0 z-30 shrink-0">
        <div className="w-full px-3 md:px-5 h-14 md:h-16 flex items-center justify-between gap-3">

          {/* Left: logo + title */}
          <div className="flex items-center gap-2 md:gap-3 min-w-0">
            <button
              className="lg:hidden p-2 rounded-lg hover:bg-slate-100 transition-colors shrink-0"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="القائمة"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <div className="w-8 h-8 md:w-10 md:h-10 bg-primary/10 rounded-xl flex items-center justify-center text-primary shrink-0">
              <Activity className="w-5 h-5 md:w-6 md:h-6" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base md:text-xl font-bold text-slate-900 leading-none truncate">مُحلل الإشارات الهندسي</h1>
              <p className="text-[11px] md:text-sm text-slate-500 font-sans mt-0.5 font-semibold tracking-wide" dir="ltr">Signal Analyzer Pro</p>
            </div>
          </div>

          {/* Right: subtitle (desktop only) */}
          <p className="text-sm text-slate-500 hidden md:block font-medium shrink-0">
            مرحباً بكم يا بشمهندسين في أداة تحليل الإشارات والنظم
          </p>
        </div>
      </header>

      {/* ── Body ── */}
      <div className="flex flex-1 overflow-hidden">

        {/* Sidebar — desktop static, mobile slide-over */}
        <aside
          className={`
            fixed inset-y-0 right-0 z-20 w-60 bg-white border-l border-slate-200 pt-14 md:pt-16
            transition-transform duration-300 ease-in-out
            lg:static lg:translate-x-0 lg:pt-0 lg:shrink-0
            ${mobileMenuOpen ? 'translate-x-0 shadow-2xl' : 'translate-x-full'}
          `}
        >
          <div className="h-full overflow-y-auto p-3 py-5">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 px-3 font-sans" dir="ltr">
              Lecture Points
            </p>
            <nav className="space-y-1">
              {POINTS.map((point) => {
                const isActive = activePoint === point.id;
                return (
                  <button
                    key={point.id}
                    onClick={() => { setActivePoint(point.id); setMobileMenuOpen(false); }}
                    className={`
                      w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all text-right group
                      ${isActive
                        ? 'bg-primary text-white shadow-md shadow-primary/25'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}
                    `}
                  >
                    <div className={`
                      flex items-center justify-center w-7 h-7 rounded-lg shrink-0 font-mono font-bold text-sm
                      ${isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500 group-hover:bg-white'}
                    `}>
                      {point.id}
                    </div>
                    <div className="flex-1 min-w-0 text-right">
                      <div className="font-bold text-sm leading-tight truncate" dir="ltr">{point.engTitle}</div>
                      <div className={`text-[10px] mt-0.5 ${isActive ? 'text-white/70' : 'text-slate-400'}`}>
                        {point.title}
                      </div>
                    </div>
                  </button>
                );
              })}
            </nav>
          </div>
        </aside>

        {/* Mobile overlay */}
        {mobileMenuOpen && (
          <div
            className="fixed inset-0 bg-black/40 z-10 lg:hidden backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
        )}

        {/* Main content */}
        <main className="flex-1 overflow-y-auto">
          <div className="max-w-7xl mx-auto p-3 md:p-5">
            {children}
          </div>
        </main>
      </div>

      {/* ── Mobile bottom nav ── */}
      <nav className="lg:hidden shrink-0 bg-white border-t border-slate-200 flex overflow-x-auto">
        {POINTS.map((point) => {
          const isActive = activePoint === point.id;
          return (
            <button
              key={point.id}
              onClick={() => setActivePoint(point.id)}
              className={`
                flex flex-col items-center justify-center gap-0.5 px-3 py-2 min-w-[52px] shrink-0 transition-colors
                ${isActive ? 'text-primary border-t-2 border-primary bg-primary/5' : 'text-slate-400 border-t-2 border-transparent'}
              `}
            >
              <span className="font-mono font-bold text-sm leading-none">{point.id}</span>
              <span className="text-[9px] font-sans leading-tight text-center">{point.engTitle.split(' ')[0]}</span>
            </button>
          );
        })}
      </nav>

    </div>
  );
}
