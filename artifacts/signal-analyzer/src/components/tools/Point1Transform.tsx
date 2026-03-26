import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BlockMath } from 'react-katex';
import { AlertCircle, Play, Settings2, ChevronDown, ChevronUp, Wand2 } from 'lucide-react';
import { useTransformSignal } from '@workspace/api-client-react';

import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SignalChart } from '../SignalChart';
import { parseNumberArray } from '@/lib/utils';
import { processContinuousData } from '../DiscontinuityProcessor';
import { SignalLine } from '../SignalChart';
import { ManualDrawingCanvas } from '../ManualDrawingCanvas';

export function Point1Transform() {
  const [tInput, setTInput] = useState("0 1 2 3");
  const [xInput, setXInput] = useState("1 2 1 0");
  const [expression, setExpression] = useState("t-1");
  const [domain, setDomain] = useState<"continuous" | "discrete">("continuous");
  const [mode, setMode] = useState<"automatic" | "manual">("automatic");
  const [controlsOpen, setControlsOpen] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const tValues = useMemo(() => parseNumberArray(tInput), [tInput]);
  const xValues = useMemo(() => parseNumberArray(xInput), [xInput]);

  const mutation = useTransformSignal({
    mutation: {
      onError: (err: any) => setErrorMsg(err?.response?.data?.error || "حدث خطأ أثناء المعالجة")
    }
  });

  const handleApply = () => {
    setErrorMsg(null);
    if (tValues.length !== xValues.length) {
      setErrorMsg("⚠️ يرجى التأكد من تساوي عدد قيم x مع قيم t/n.");
      return;
    }
    if (!expression.trim()) {
      setErrorMsg("الرجاء إدخال دالة التحويل");
      return;
    }
    mutation.mutate({ data: { tValues, xValues, expression, domain } });
  };

  const chartData = useMemo(() => {
    const result = mutation.data;
    if (!result) return [];
    const allTSet = new Set([...tValues, ...(result.newTValues || [])]);
    const allT = Array.from(allTSet).sort((a, b) => a - b);
    let data = allT.map(t => {
      const origIdx = tValues.indexOf(t);
      const transIdx = result.newTValues.indexOf(t);
      return {
        t,
        x_orig: origIdx >= 0 ? xValues[origIdx] : null,
        x_trans: transIdx >= 0 ? result.xValues[transIdx] : null,
      };
    });
    return data;
  }, [tValues, xValues, mutation.data, domain]);

  const ToggleBtn = ({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) => (
    <button
      onClick={onClick}
      className={`flex-1 py-2.5 px-3 rounded-lg text-sm font-semibold transition-all duration-200 ${
        active
          ? 'bg-primary text-white shadow-md shadow-primary/30'
          : 'bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-700'
      }`}
    >
      {children}
    </button>
  );

  return (
    <div className="flex flex-col gap-4 lg:grid lg:grid-cols-12 lg:gap-6 lg:items-start">

      {/* ── CONTROL PANEL ── */}
      <div className="lg:col-span-4">

        {/* Mobile: collapsible header */}
        <div className="lg:hidden">
          <button
            onClick={() => setControlsOpen(v => !v)}
            className="w-full flex items-center justify-between px-4 py-3 bg-white rounded-2xl border border-slate-200 shadow-sm text-slate-800 font-semibold"
          >
            <span className="flex items-center gap-2 text-primary">
              <Settings2 className="w-4 h-4" />
              لوحة التحكم
            </span>
            {controlsOpen ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
          </button>
        </div>

        <AnimatePresence initial={false}>
          {(controlsOpen) && (
            <motion.div
              key="controls"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.25 }}
              className="overflow-hidden mt-3 lg:mt-0"
            >
              <Card className="border-slate-200 shadow-md overflow-hidden rounded-2xl">
                {/* Accent bar */}
                <div className="h-1.5 bg-gradient-to-r from-primary to-blue-400 w-full" />

                {/* Desktop header */}
                <div className="hidden lg:flex items-center gap-2 px-5 py-4 border-b border-slate-100 bg-slate-50">
                  <Settings2 className="w-4 h-4 text-primary" />
                  <span className="font-bold text-slate-700 text-sm">لوحة التحكم</span>
                </div>

                <CardContent className="p-4 md:p-5 space-y-4">

                  {/* Input Mode */}
                  <div className="space-y-2">
                    <Label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Input Mode</Label>
                    <div className="flex gap-2">
                      <ToggleBtn active={mode === "automatic"} onClick={() => setMode("automatic")}>Automatic</ToggleBtn>
                      <ToggleBtn active={mode === "manual"} onClick={() => setMode("manual")}>Manual</ToggleBtn>
                    </div>
                  </div>

                  {mode === "automatic" && (
                    <>
                      {/* t/n values */}
                      <div className="space-y-1.5" dir="ltr">
                        <Label className="text-xs font-bold text-primary font-mono">t / n Values</Label>
                        <Input
                          value={tInput}
                          onChange={e => setTInput(e.target.value)}
                          placeholder="0 1 2 3"
                          className="font-mono text-center text-base tracking-widest bg-slate-50 border-slate-200 focus:border-primary rounded-xl h-11"
                        />
                      </div>

                      {/* x values */}
                      <div className="space-y-1.5" dir="ltr">
                        <Label className="text-xs font-bold text-primary font-mono">Amplitude (x)</Label>
                        <Input
                          value={xInput}
                          onChange={e => setXInput(e.target.value)}
                          placeholder="1 2 1 0"
                          className="font-mono text-center text-base tracking-widest bg-slate-50 border-slate-200 focus:border-primary rounded-xl h-11"
                        />
                      </div>

                      {/* Divider */}
                      <div className="border-t border-dashed border-slate-200 pt-4 space-y-4">
                        {/* Transformation eq */}
                        <div className="space-y-1.5" dir="ltr">
                          <Label className="text-xs font-bold text-primary font-mono">Transformation eq.</Label>
                          <Input
                            value={expression}
                            onChange={e => setExpression(e.target.value)}
                            placeholder="t-1"
                            className="font-mono text-center text-base tracking-widest border-slate-200 focus:border-primary rounded-xl h-11"
                          />
                        </div>

                        {/* Domain */}
                        <div className="space-y-1.5">
                          <Label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Domain</Label>
                          <div className="flex gap-2" dir="ltr">
                            <ToggleBtn active={domain === "continuous"} onClick={() => setDomain("continuous")}>Continuous (t)</ToggleBtn>
                            <ToggleBtn active={domain === "discrete"} onClick={() => setDomain("discrete")}>Discrete (n)</ToggleBtn>
                          </div>
                        </div>
                      </div>

                      {/* Apply Button */}
                      <Button
                        onClick={handleApply}
                        disabled={mutation.isPending}
                        className="w-full h-12 text-base font-bold rounded-xl shadow-lg shadow-primary/20 gap-2 mt-2"
                      >
                        {mutation.isPending ? (
                          <span className="flex items-center gap-2 font-arabic">
                            <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                            </svg>
                            جاري المعالجة...
                          </span>
                        ) : (
                          <span className="flex items-center gap-2 font-arabic">
                            <Wand2 className="w-4 h-4" />
                            تطبيق التحويل
                          </span>
                        )}
                      </Button>
                    </>
                  )}

                  {mode === "manual" && (
                    <p className="text-slate-400 text-sm font-arabic text-center py-2">
                      لوحة الرسم تظهر في المساحة الكبيرة على اليسار
                    </p>
                  )}

                  {/* Error */}
                  <AnimatePresence>
                    {errorMsg && (
                      <motion.div
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        className="flex items-start gap-2 p-3 bg-red-50 border border-red-100 text-red-600 rounded-xl text-sm font-arabic"
                      >
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{errorMsg}</span>
                      </motion.div>
                    )}
                  </AnimatePresence>

                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ── RESULTS PANEL ── */}
      <div className="lg:col-span-8 space-y-4">
        <AnimatePresence>
          {mode === "manual" ? (
            <motion.div
              key="manual-canvas"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 16 }}
              transition={{ duration: 0.25 }}
            >
              <Card className="rounded-2xl border-slate-200 shadow-md overflow-hidden">
                <div className="flex items-center gap-2 px-5 py-3.5 border-b border-slate-100 bg-slate-50">
                  <div className="w-2 h-2 rounded-full bg-primary" />
                  <h2 className="font-bold text-slate-800 text-sm font-arabic">لوحة الرسم اليدوي — Manual Drawing</h2>
                </div>
                <CardContent className="p-3 md:p-4">
                  <ManualDrawingCanvas />
                </CardContent>
              </Card>
            </motion.div>
          ) : mutation.data ? (
            <motion.div
              key="results"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="space-y-4"
            >
              {/* Algebraic Solution */}
              <Card className="rounded-2xl border-slate-200 shadow-md overflow-hidden">
                <div className="flex items-center gap-2 px-5 py-3.5 bg-blue-50 border-b border-blue-100">
                  <div className="w-2 h-2 rounded-full bg-blue-500" />
                  <h2 className="font-bold text-blue-900 text-sm font-arabic">الحل الجبري — Algebraic Solution</h2>
                </div>
                <CardContent className="p-4 md:p-5">
                  <div className="flex flex-col md:flex-row gap-4">
                    {/* Formula */}
                    <div className="flex-1 bg-slate-50 border border-slate-100 rounded-xl p-5 flex items-center justify-center min-h-[96px] overflow-x-auto" dir="ltr">
                      <div className="text-xl md:text-2xl">
                        <BlockMath math={mutation.data.latexFormula} />
                      </div>
                    </div>
                    {/* Summary */}
                    <div className="flex-1 bg-gradient-to-br from-primary/5 to-blue-50 border border-primary/10 rounded-xl p-5 flex items-center">
                      <p className="text-slate-700 text-sm leading-relaxed font-arabic">{mutation.data.summary}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Chart */}
              <Card className="rounded-2xl border-slate-200 shadow-md overflow-hidden">
                <div className="flex items-center gap-2 px-5 py-3.5 border-b border-slate-100 bg-slate-50">
                  <div className="w-2 h-2 rounded-full bg-primary" />
                  <h2 className="font-bold text-slate-800 text-sm font-arabic">التمثيل البياني — Visualization</h2>
                  {/* Legend */}
                  <div className="mr-auto flex items-center gap-4 text-xs text-slate-500" dir="ltr">
                    <span className="flex items-center gap-1.5">
                      <span className="w-5 h-0.5 border-t-2 border-dashed border-slate-400 inline-block" />
                      Original
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-5 h-0.5 bg-primary inline-block" />
                      Transformed
                    </span>
                  </div>
                </div>
                <CardContent className="p-3 md:p-5">
                  <SignalChart
                    data={chartData}
                    domain={domain}
                    xAxisKey="t"
                    xLabel={domain === 'continuous' ? 't (Time)' : 'n (Samples)'}
                    lines={[
                      { key: 'x_orig', name: 'Original', color: '#94a3b8', isDashed: true },
                      { key: 'x_trans', name: 'Transformed', color: '#2563eb' }
                    ]}
                    processDiscontinuities={domain === 'continuous'}
                  />
                </CardContent>
              </Card>
            </motion.div>
          ) : (
            <motion.div
              key="placeholder"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/60 py-16 px-6 text-center gap-3 min-h-[240px]"
            >
              <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mb-1">
                <Wand2 className="w-7 h-7 text-primary/60" />
              </div>
              <p className="font-bold text-slate-600 font-arabic text-base">النتائج ستظهر هنا</p>
              <p className="text-slate-400 text-sm font-arabic">أدخل القيم واضغط «تطبيق التحويل»</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

    </div>
  );
}
