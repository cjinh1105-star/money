import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Calculator,
  Check,
  CheckCircle2,
  Pencil,
  RotateCcw,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import {
  evaluateSalesTarget,
  EvaluationHistoryItem,
  EvaluationResult,
  formatManwon,
  VerdictStatus,
} from './lib/salesEvaluator';

const CREATOR_STORAGE_KEY = 'sales_checker_creator_name';
const HISTORY_STORAGE_KEY = 'sales_checker_history_v1';

interface ScenarioPreset {
  label: string;
  target: string;
  current: string;
  additional: string;
}

const PRESETS: ScenarioPreset[] = [
  { label: '목표달성 예시', target: '10000', current: '7500', additional: '2800' },
  { label: '목표근접 예시', target: '10000', current: '7000', additional: '2300' },
  { label: '목표미달 예시', target: '10000', current: '5500', additional: '2000' },
];

function getStatusStyles(status: VerdictStatus) {
  switch (status) {
    case '목표달성':
      return {
        container: 'bg-emerald-50/70 border-emerald-200',
        text: 'text-emerald-800',
        subtext: 'text-emerald-700',
        barPrimary: 'bg-emerald-600',
        barSecondary: 'bg-emerald-400',
        Icon: CheckCircle2,
        description: '예상 총 매출이 월 목표 매출 이상입니다.',
      };
    case '목표근접':
      return {
        container: 'bg-amber-50/70 border-amber-200',
        text: 'text-amber-800',
        subtext: 'text-amber-700',
        barPrimary: 'bg-slate-800',
        barSecondary: 'bg-amber-500',
        Icon: TrendingUp,
        description: '예상 총 매출이 월 목표 매출의 90% 이상입니다.',
      };
    case '목표미달':
      return {
        container: 'bg-red-50/70 border-red-200',
        text: 'text-red-800',
        subtext: 'text-red-700',
        barPrimary: 'bg-slate-800',
        barSecondary: 'bg-red-500',
        Icon: AlertTriangle,
        description: '예상 총 매출이 월 목표 매출의 90% 미만입니다.',
      };
  }
}

export default function App() {
  const [creatorName, setCreatorName] = useState<string>(() => {
    try {
      return localStorage.getItem(CREATOR_STORAGE_KEY) || '이름';
    } catch {
      return '이름';
    }
  });
  const [isEditingCreator, setIsEditingCreator] = useState(false);
  const [creatorDraft, setCreatorDraft] = useState(creatorName);
  const creatorInputRef = useRef<HTMLInputElement>(null);

  const [targetInput, setTargetInput] = useState<string>('');
  const [currentInput, setCurrentInput] = useState<string>('');
  const [additionalInput, setAdditionalInput] = useState<string>('');
  const [result, setResult] = useState<EvaluationResult | null>(null);

  const [history, setHistory] = useState<EvaluationHistoryItem[]>(() => {
    try {
      const saved = localStorage.getItem(HISTORY_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as EvaluationHistoryItem[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    if (isEditingCreator) {
      creatorInputRef.current?.focus();
      creatorInputRef.current?.select();
    }
  }, [isEditingCreator]);

  useEffect(() => {
    try {
      localStorage.setItem(CREATOR_STORAGE_KEY, creatorName);
    } catch {
      // Ignore storage quota errors
    }
  }, [creatorName]);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage quota errors
    }
  }, [history]);

  const saveCreatorName = () => {
    const cleaned = creatorDraft.trim();
    const nextName = cleaned.length > 0 ? cleaned : '이름';
    setCreatorName(nextName);
    setCreatorDraft(nextName);
    setIsEditingCreator(false);
  };

  const runEvaluation = (target: string, current: string, additional: string) => {
    const evaluation = evaluateSalesTarget(target, current, additional);
    setResult(evaluation);

    if (evaluation.kind === 'success') {
      const now = new Date();
      const timeLabel = now.toLocaleTimeString('ko-KR', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
      const entry: EvaluationHistoryItem = {
        ...evaluation,
        id: `${now.getTime()}-${Math.random().toString(36).slice(2, 7)}`,
        evaluatedAt: timeLabel,
      };
      setHistory((prev) => [entry, ...prev].slice(0, 10));
    }
  };

  const handleCalculate = (e: React.FormEvent) => {
    e.preventDefault();
    runEvaluation(targetInput, currentInput, additionalInput);
  };

  const handleReset = () => {
    setTargetInput('');
    setCurrentInput('');
    setAdditionalInput('');
    setResult(null);
  };

  const handleApplyPreset = (preset: ScenarioPreset) => {
    setTargetInput(preset.target);
    setCurrentInput(preset.current);
    setAdditionalInput(preset.additional);
    runEvaluation(preset.target, preset.current, preset.additional);
  };

  const handleLoadHistory = (item: EvaluationHistoryItem) => {
    const t = String(item.target);
    const c = String(item.current);
    const a = String(item.additional);
    setTargetInput(t);
    setCurrentInput(c);
    setAdditionalInput(a);
    setResult(evaluateSalesTarget(t, c, a));
  };

  const renderProgressVisual = () => {
    if (!result || result.kind !== 'success') return null;

    const { target, current, additional, status } = result;
    const styles = getStatusStyles(status);

    const denominator = target > 0 ? target : Math.max(current + additional, 1);
    const rawCurrentPct = (current / denominator) * 100;
    const rawAdditionalPct = (additional / denominator) * 100;

    const clampedCurrentPct = Math.min(100, Math.max(0, rawCurrentPct));
    const clampedAdditionalPct = Math.min(
      100 - clampedCurrentPct,
      Math.max(0, rawAdditionalPct),
    );

    return (
      <div className="pt-5 border-t border-slate-200">
        <div className="flex items-center justify-between text-xs text-slate-600 mb-2.5">
          <span className="font-medium text-slate-700">목표 대비 진행 현황</span>
          <span className="font-mono tabular-nums text-slate-700">
            달성률 {result.achievementRate}%
          </span>
        </div>

        <div className="relative h-3 w-full bg-slate-100 rounded-sm overflow-hidden border border-slate-200">
          <div
            className={`absolute inset-y-0 left-0 ${styles.barPrimary} transition-all duration-200`}
            style={{ width: `${clampedCurrentPct}%` }}
          />
          <div
            className={`absolute inset-y-0 ${styles.barSecondary} transition-all duration-200`}
            style={{
              left: `${clampedCurrentPct}%`,
              width: `${clampedAdditionalPct}%`,
            }}
          />
          {target > 0 && (
            <div
              className="absolute inset-y-0 w-px bg-slate-900/40"
              style={{ left: '90%' }}
              title="목표근접 기준선 (90%)"
            />
          )}
        </div>

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5">
              <span className={`w-2.5 h-2.5 rounded-xs ${styles.barPrimary}`} aria-hidden="true" />
              <span>현재 달성 매출</span>
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1.5">
              <span className={`w-2.5 h-2.5 rounded-xs ${styles.barSecondary}`} aria-hidden="true" />
              <span>추가 계약 매출</span>
            </span>
          </div>
          {target > 0 && (
            <span className="font-mono tabular-nums text-slate-500">
              근접 기준 90% ({formatManwon(Math.round(target * 0.9 * 100) / 100)}만원)
            </span>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Title Row */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            월 목표 매출달성 판정기
          </h1>

          <div className="flex items-center justify-end shrink-0">
            {isEditingCreator ? (
              <div className="flex items-center gap-1.5">
                <label htmlFor="creator-name-input" className="text-sm text-slate-600 whitespace-nowrap">
                  제작자:
                </label>
                <input
                  id="creator-name-input"
                  ref={creatorInputRef}
                  type="text"
                  value={creatorDraft}
                  onChange={(e) => setCreatorDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      saveCreatorName();
                    } else if (e.key === 'Escape') {
                      setCreatorDraft(creatorName);
                      setIsEditingCreator(false);
                    }
                  }}
                  onBlur={saveCreatorName}
                  placeholder="이름 입력"
                  className="w-28 sm:w-36 px-2.5 py-1 text-sm text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
                />
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    saveCreatorName();
                  }}
                  className="inline-flex items-center justify-center px-2.5 py-1 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  <Check className="w-3.5 h-3.5 mr-1" />
                  저장
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setCreatorDraft(creatorName);
                  setIsEditingCreator(true);
                }}
                title="클릭하여 제작자 이름 수정"
                className="group inline-flex items-center gap-1.5 text-sm sm:text-base font-medium text-slate-700 hover:text-slate-950 transition-colors whitespace-nowrap shrink-0 py-1 px-2 -mr-2 rounded-md hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
              >
                <span>제작자: {creatorName}</span>
                <Pencil className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-700 transition-colors" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left Panel: Inputs */}
          <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
            <div>
              <div className="pb-4 border-b border-slate-100">
                <h2 className="text-base font-semibold text-slate-900">매출 항목 입력</h2>
                <p className="mt-1 text-xs text-slate-500">
                  단위: 만원 · 빈칸이나 음수 없이 수치를 입력하세요.
                </p>
              </div>

              <form noValidate onSubmit={handleCalculate} className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="target-sales"
                    className="block text-sm font-medium text-slate-800 mb-1.5"
                  >
                    월 목표 매출
                  </label>
                  <div className="relative">
                    <input
                      id="target-sales"
                      type="number"
                      step="any"
                      inputMode="decimal"
                      value={targetInput}
                      onChange={(e) => setTargetInput(e.target.value)}
                      placeholder="예: 10000"
                      className="w-full h-11 pl-3.5 pr-12 text-right font-mono tabular-nums text-base text-slate-900 bg-white border border-slate-300 rounded-lg placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-700 transition-colors"
                    />
                    <span className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-xs font-medium text-slate-500">
                      만원
                    </span>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="current-sales"
                    className="block text-sm font-medium text-slate-800 mb-1.5"
                  >
                    현재 달성 매출
                  </label>
                  <div className="relative">
                    <input
                      id="current-sales"
                      type="number"
                      step="any"
                      inputMode="decimal"
                      value={currentInput}
                      onChange={(e) => setCurrentInput(e.target.value)}
                      placeholder="예: 7200"
                      className="w-full h-11 pl-3.5 pr-12 text-right font-mono tabular-nums text-base text-slate-900 bg-white border border-slate-300 rounded-lg placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-700 transition-colors"
                    />
                    <span className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-xs font-medium text-slate-500">
                      만원
                    </span>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="additional-sales"
                    className="block text-sm font-medium text-slate-800 mb-1.5"
                  >
                    추가 계약 매출
                  </label>
                  <div className="relative">
                    <input
                      id="additional-sales"
                      type="number"
                      step="any"
                      inputMode="decimal"
                      value={additionalInput}
                      onChange={(e) => setAdditionalInput(e.target.value)}
                      placeholder="예: 2100"
                      className="w-full h-11 pl-3.5 pr-12 text-right font-mono tabular-nums text-base text-slate-900 bg-white border border-slate-300 rounded-lg placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-700 transition-colors"
                    />
                    <span className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-xs font-medium text-slate-500">
                      만원
                    </span>
                  </div>
                </div>

                <div className="pt-2 flex items-center gap-2.5">
                  <button
                    type="submit"
                    className="flex-1 min-h-[44px] px-5 py-2.5 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 active:bg-slate-950 rounded-lg transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
                  >
                    <Calculator className="w-4 h-4" aria-hidden="true" />
                    계산하기
                  </button>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="min-h-[44px] px-4 py-2.5 inline-flex items-center justify-center gap-1.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
                  >
                    <RotateCcw className="w-4 h-4" aria-hidden="true" />
                    초기화
                  </button>
                </div>
              </form>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100">
              <div className="text-xs font-medium text-slate-500 mb-2">빠른 입력 예시</div>
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                {PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => handleApplyPreset(preset)}
                    className="flex-1 py-1.5 px-2 text-xs font-medium text-slate-700 hover:text-slate-950 hover:bg-white rounded-md transition-colors cursor-pointer whitespace-nowrap truncate"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Right Panel: Judgment Result */}
          <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
            <div>
              <div className="pb-4 border-b border-slate-100 flex items-center justify-between gap-4">
                <h2 className="text-base font-semibold text-slate-900">달성 판정 결과</h2>
                <span className="text-xs text-slate-500 whitespace-nowrap">
                  예상 총 매출 = 현재 달성 매출 + 추가 계약 매출
                </span>
              </div>

              {result === null && (
                <div className="py-10 flex flex-col items-center text-center">
                  <div className="w-11 h-11 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-500 mb-4">
                    <Calculator className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <p className="text-sm font-medium text-slate-800">
                    매출 금액을 입력하고 &lsquo;계산하기&rsquo; 버튼을 눌러주세요.
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    입력된 금액을 기준으로 목표달성, 목표근접, 목표미달 여부를 즉시 판정합니다.
                  </p>

                  <div className="mt-8 w-full border border-slate-200 rounded-lg divide-y divide-slate-200 text-left">
                    <div className="px-4 py-2.5 flex items-center justify-between gap-4 text-xs">
                      <span className="font-semibold text-emerald-700 whitespace-nowrap">목표달성</span>
                      <span className="text-slate-600">예상 총 매출이 월 목표 매출 이상인 경우</span>
                    </div>
                    <div className="px-4 py-2.5 flex items-center justify-between gap-4 text-xs">
                      <span className="font-semibold text-amber-700 whitespace-nowrap">목표근접</span>
                      <span className="text-slate-600">예상 총 매출이 월 목표 매출의 90% 이상 ~ 100% 미만인 경우</span>
                    </div>
                    <div className="px-4 py-2.5 flex items-center justify-between gap-4 text-xs">
                      <span className="font-semibold text-red-700 whitespace-nowrap">목표미달</span>
                      <span className="text-slate-600">예상 총 매출이 월 목표 매출의 90% 미만인 경우</span>
                    </div>
                  </div>
                </div>
              )}

              {result?.kind === 'error' && (
                <div className="mt-6 border border-red-200 bg-red-50/70 rounded-lg p-6">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="w-6 h-6 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <p className="text-lg font-bold text-red-800">{result.message}</p>
                      <p className="mt-1 text-sm text-red-700">
                        월 목표 매출, 현재 달성 매출, 추가 계약 매출에 빈칸이 있거나 0보다 작은 음수가 입력되지 않았는지 확인해주세요.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {result?.kind === 'success' && (() => {
                const styles = getStatusStyles(result.status);
                const StatusIcon = styles.Icon;

                return (
                  <div className="mt-5 space-y-6">
                    {/* Primary Result Box: 예상 총 매출 + 판정 */}
                    <div className={`border rounded-lg p-5 ${styles.container}`}>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 items-center">
                        <div>
                          <div className="text-xs font-medium text-slate-600">예상 총 매출</div>
                          <div className="mt-1 text-2xl sm:text-3xl font-bold font-mono tabular-nums tracking-tight text-slate-900">
                            {formatManwon(result.expectedTotal)}
                            <span className="text-base font-sans font-semibold text-slate-600 ml-1">
                              만원
                            </span>
                          </div>
                        </div>

                        <div className="sm:border-l sm:border-slate-900/10 sm:pl-6">
                          <div className="text-xs font-medium text-slate-600">판정</div>
                          <div className="mt-1 flex items-center gap-2.5">
                            <StatusIcon className={`w-7 h-7 shrink-0 ${styles.text}`} aria-hidden="true" />
                            <span className={`text-2xl sm:text-3xl font-bold tracking-tight ${styles.text}`}>
                              {result.status}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 pt-3 border-t border-slate-900/10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5">
                        <p className={`text-xs ${styles.subtext}`}>
                          {styles.description}
                        </p>
                        {result.shortfallMessage !== null && (
                          <div className={`text-base sm:text-lg font-bold font-mono tabular-nums ${styles.subtext}`}>
                            {result.shortfallMessage}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Quantitative Breakdown Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 border border-slate-200 rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
                      <div className="p-4">
                        <div className="text-xs text-slate-500">월 목표 매출</div>
                        <div className="mt-1 text-base sm:text-lg font-semibold font-mono tabular-nums text-slate-900">
                          {formatManwon(result.target)}
                          <span className="text-xs font-sans font-normal text-slate-500 ml-0.5">만원</span>
                        </div>
                      </div>
                      <div className="p-4">
                        <div className="text-xs text-slate-500">현재 + 추가 매출</div>
                        <div className="mt-1 text-sm sm:text-base font-semibold font-mono tabular-nums text-slate-900">
                          {formatManwon(result.current)} + {formatManwon(result.additional)}
                          <span className="text-xs font-sans font-normal text-slate-500 ml-0.5">만원</span>
                        </div>
                      </div>
                      <div className="p-4">
                        <div className="text-xs text-slate-500">예상 달성률</div>
                        <div className="mt-1 text-base sm:text-lg font-semibold font-mono tabular-nums text-slate-900">
                          {result.achievementRate}
                          <span className="text-xs font-sans font-normal text-slate-500 ml-0.5">%</span>
                        </div>
                      </div>
                      <div className="p-4">
                        <div className="text-xs text-slate-500">
                          {result.status === '목표달성' ? '목표 초과액' : '부족액'}
                        </div>
                        <div
                          className={`mt-1 text-base sm:text-lg font-semibold font-mono tabular-nums ${
                            result.status === '목표달성' ? 'text-emerald-700' : 'text-red-700'
                          }`}
                        >
                          {result.status === '목표달성'
                            ? `+${formatManwon(result.surplus)}`
                            : `-${formatManwon(result.shortfall)}`}
                          <span className="text-xs font-sans font-normal text-slate-500 ml-0.5">만원</span>
                        </div>
                      </div>
                    </div>

                    {/* Progress Visualization */}
                    {renderProgressVisual()}
                  </div>
                );
              })()}
            </div>

            {result?.kind === 'success' && (
              <div className="mt-6 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <span>
                  계산 내역: 현재 달성 {formatManwon(result.current)}만원 + 추가 계약 {formatManwon(result.additional)}만원 = 예상 총 매출 {formatManwon(result.expectedTotal)}만원
                </span>
              </div>
            )}
          </section>
        </div>

        {/* Bottom Section: Evaluation History Table */}
        <section className="mt-6 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-sm">
              <h2 className="font-semibold text-slate-900">최근 판정 기록</h2>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {history.length}건
              </span>
            </div>

            {history.length > 0 && (
              <button
                type="button"
                onClick={() => setHistory([])}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors cursor-pointer whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                기록 지우기
              </button>
            )}
          </div>

          {history.length === 0 ? (
            <div className="px-6 py-8 text-center text-xs text-slate-500">
              아직 계산 기록이 없습니다. 매출을 입력하고 &lsquo;계산하기&rsquo;를 실행하면 이곳에 비교 기록이 남습니다.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                    <th className="py-2.5 px-4 whitespace-nowrap">판정</th>
                    <th className="py-2.5 px-4 text-right whitespace-nowrap">월 목표 매출</th>
                    <th className="py-2.5 px-4 text-right whitespace-nowrap">현재 달성 매출</th>
                    <th className="py-2.5 px-4 text-right whitespace-nowrap">추가 계약 매출</th>
                    <th className="py-2.5 px-4 text-right whitespace-nowrap">예상 총 매출</th>
                    <th className="py-2.5 px-4 text-right whitespace-nowrap">달성률</th>
                    <th className="py-2.5 px-4 text-right whitespace-nowrap">부족/초과</th>
                    <th className="py-2.5 px-4 text-right whitespace-nowrap">시각</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {history.map((item) => {
                    const statusColor =
                      item.status === '목표달성'
                        ? 'text-emerald-700'
                        : item.status === '목표근접'
                          ? 'text-amber-700'
                          : 'text-red-700';

                    return (
                      <tr
                        key={item.id}
                        onClick={() => handleLoadHistory(item)}
                        className="h-10 hover:bg-slate-50 transition-colors cursor-pointer"
                        title="클릭하여 입력칸에 불러오기"
                      >
                        <td className={`py-2 px-4 font-semibold whitespace-nowrap ${statusColor}`}>
                          {item.status}
                        </td>
                        <td className="py-2 px-4 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                          {formatManwon(item.target)}만원
                        </td>
                        <td className="py-2 px-4 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                          {formatManwon(item.current)}만원
                        </td>
                        <td className="py-2 px-4 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                          {formatManwon(item.additional)}만원
                        </td>
                        <td className="py-2 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                          {formatManwon(item.expectedTotal)}만원
                        </td>
                        <td className="py-2 px-4 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                          {item.achievementRate}%
                        </td>
                        <td className="py-2 px-4 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                          {item.shortfallMessage !== null
                            ? item.shortfallMessage
                            : `목표 초과 +${formatManwon(item.surplus)}만원`}
                        </td>
                        <td className="py-2 px-4 text-right font-mono tabular-nums text-slate-400 whitespace-nowrap">
                          {item.evaluatedAt}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
