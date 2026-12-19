/**
 * Самоперевірка (formative test): питання зберігаються в модулі курсу
 * (`module.selfCheck.questions`) і перевіряються на клієнті.
 */
export type SelfCheckQuestion = {
  /** Текст питання. */
  q: string;
  /** Варіанти відповідей; правильний один. */
  options: string[];
  /** Індекс правильної відповіді (0-based). */
  correct: number;
  /** Коротке пояснення, чому саме ця відповідь правильна. */
  explanation?: string;
};

export type SelfCheck = {
  questions: SelfCheckQuestion[];
};

export type SelfCheckScore = {
  total: number;
  correct: number;
  percent: number;
};

/** Підрахунок балів: по 1 балу за кожне питання. */
export function scoreSelfCheck(
  questions: SelfCheckQuestion[],
  answers: (number | null)[],
): SelfCheckScore {
  const total = questions.length;
  const correct = questions.reduce(
    (n, q, i) => n + (answers[i] !== null && answers[i] === q.correct ? 1 : 0),
    0,
  );
  return { total, correct, percent: total ? Math.round((correct / total) * 100) : 0 };
}

/** Питання вважається валідним, якщо є текст, щонайменше 2 варіанти й коректний індекс. */
export function isValidSelfCheck(q: unknown): q is SelfCheckQuestion {
  if (!q || typeof q !== "object") return false;
  const item = q as Partial<SelfCheckQuestion>;
  return (
    typeof item.q === "string" &&
    item.q.trim().length > 0 &&
    Array.isArray(item.options) &&
    item.options.length >= 2 &&
    item.options.every((o) => typeof o === "string" && o.trim().length > 0) &&
    typeof item.correct === "number" &&
    Number.isInteger(item.correct) &&
    item.correct >= 0 &&
    item.correct < item.options.length
  );
}

/** Модуль має готовий тест для самоперевірки. */
export function hasSelfCheck(check: SelfCheck | undefined | null): boolean {
  return Array.isArray(check?.questions) && check.questions.some(isValidSelfCheck);
}
