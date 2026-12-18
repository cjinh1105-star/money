export type VerdictStatus = '목표달성' | '목표근접' | '목표미달';

export interface EvaluationSuccess {
  kind: 'success';
  target: number;
  current: number;
  additional: number;
  expectedTotal: number;
  status: VerdictStatus;
  shortfall: number;
  shortfallMessage: string | null;
  achievementRate: number;
  surplus: number;
}

export interface EvaluationError {
  kind: 'error';
  message: '값을 확인해주세요';
}

export type EvaluationResult = EvaluationSuccess | EvaluationError;

export interface EvaluationHistoryItem extends EvaluationSuccess {
  id: string;
  evaluatedAt: string;
}

function roundClean(value: number): number {
  return Math.round(value * 10000) / 10000;
}

export function evaluateSalesTarget(
  targetRaw: string,
  currentRaw: string,
  additionalRaw: string,
): EvaluationResult {
  const trimmedTarget = targetRaw.trim();
  const trimmedCurrent = currentRaw.trim();
  const trimmedAdditional = additionalRaw.trim();

  if (trimmedTarget === '' || trimmedCurrent === '' || trimmedAdditional === '') {
    return { kind: 'error', message: '값을 확인해주세요' };
  }

  const target = Number(trimmedTarget);
  const current = Number(trimmedCurrent);
  const additional = Number(trimmedAdditional);

  if (
    !Number.isFinite(target) ||
    !Number.isFinite(current) ||
    !Number.isFinite(additional) ||
    target < 0 ||
    current < 0 ||
    additional < 0
  ) {
    return { kind: 'error', message: '값을 확인해주세요' };
  }

  const expectedTotal = roundClean(current + additional);

  let status: VerdictStatus;
  if (expectedTotal >= target) {
    status = '목표달성';
  } else if (expectedTotal * 10 >= target * 9) {
    status = '목표근접';
  } else {
    status = '목표미달';
  }

  const shortfall = status === '목표달성' ? 0 : roundClean(target - expectedTotal);
  const surplus = status === '목표달성' ? roundClean(expectedTotal - target) : 0;
  const shortfallMessage =
    status === '목표달성' ? null : `목표까지 ${shortfall}만원 부족`;

  const achievementRate =
    target === 0 ? 100 : Math.round((expectedTotal / target) * 1000) / 10;

  return {
    kind: 'success',
    target: roundClean(target),
    current: roundClean(current),
    additional: roundClean(additional),
    expectedTotal,
    status,
    shortfall,
    shortfallMessage,
    achievementRate,
    surplus,
  };
}

export function formatManwon(value: number): string {
  return value.toLocaleString('ko-KR', {
    maximumFractionDigits: 4,
  });
}
