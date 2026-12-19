import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, XCircle, RotateCcw, ArrowRight } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { scoreSelfCheck, type SelfCheckQuestion } from "@/lib/self-check";

/**
 * Самоперевірка: питання показуються по одному, після кожного вибору
 * одразу видно результат і пояснення, наприкінці — бали й відсоток.
 */
export function SelfCheckDialog({
  title,
  questions,
  open,
  onOpenChange,
}: {
  title: string;
  questions: SelfCheckQuestion[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [answers, setAnswers] = useState<(number | null)[]>(() =>
    questions.map(() => null),
  );
  const [finished, setFinished] = useState(false);

  const reset = () => {
    setIndex(0);
    setSelected(null);
    setAnswers(questions.map(() => null));
    setFinished(false);
  };

  // Новий тест або повторне відкриття — завжди з першого питання.
  useEffect(() => {
    if (open) reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, questions]);

  const total = questions.length;
  const q = questions[index];
  const answered = selected !== null;
  const isCorrect = answered && selected === q?.correct;
  const score = useMemo(() => scoreSelfCheck(questions, answers), [questions, answers]);

  const choose = (option: number) => {
    if (answered) return;
    setSelected(option);
    setAnswers((prev) => prev.map((a, i) => (i === index ? option : a)));
  };

  const next = () => {
    if (index + 1 < total) {
      setIndex(index + 1);
      setSelected(null);
    } else {
      setFinished(true);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] w-[calc(100vw-1.5rem)] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-lg">Самоперевірка</DialogTitle>
          <DialogDescription className="text-sm">{title}</DialogDescription>
        </DialogHeader>

        {finished ? (
          <div className="space-y-5">
            <div className="rounded-2xl border border-border bg-card p-5 text-center">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Ваш результат
              </p>
              <p className="mt-1 text-4xl font-medium leading-tight">
                {score.correct} / {score.total}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                балів · {score.percent}% правильних відповідей
              </p>
            </div>

            <ul className="space-y-2">
              {questions.map((item, i) => {
                const ok = answers[i] === item.correct;
                return (
                  <li
                    key={i}
                    className={`rounded-lg border px-3 py-2 text-sm ${
                      ok
                        ? "border-transparent bg-accent text-accent-foreground"
                        : "border-destructive/40 bg-destructive/5"
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      {ok ? (
                        <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />
                      ) : (
                        <XCircle className="mt-0.5 size-4 shrink-0 text-destructive" />
                      )}
                      <div className="min-w-0 space-y-1">
                        <p className="font-medium leading-snug">
                          {i + 1}. {item.q}
                        </p>
                        {!ok && (
                          <p className="text-muted-foreground">
                            Правильно: {item.options[item.correct]}
                          </p>
                        )}
                        {item.explanation && !ok && (
                          <p className="text-muted-foreground">{item.explanation}</p>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={reset}>
                <RotateCcw className="size-4" />
                Пройти ще раз
              </Button>
              <Button onClick={() => onOpenChange(false)}>Закрити</Button>
            </div>
          </div>
        ) : !q ? null : (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>
                Питання {index + 1} з {total}
              </span>
              <span>по 1 балу за питання</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary transition-all"
                style={{ width: `${total ? ((index + 1) / total) * 100 : 0}%` }}
              />
            </div>

            <p className="text-base font-medium leading-snug">{q?.q}</p>

            <div className="space-y-2" role="group" aria-label="Варіанти відповіді">
              {q?.options.map((option, i) => {
                const isSelected = selected === i;
                const isRight = i === q.correct;
                let cls = "border-border bg-card hover:bg-accent";
                if (answered && isRight) {
                  cls = "border-primary bg-accent text-accent-foreground";
                } else if (answered && isSelected && !isRight) {
                  cls = "border-destructive bg-destructive/10";
                }
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => choose(i)}
                    disabled={answered}
                    aria-pressed={isSelected}
                    className={`flex w-full items-start gap-3 rounded-lg border px-4 py-3 text-left text-sm transition-colors disabled:cursor-default ${cls}`}
                  >
                    <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border border-current text-[11px] font-semibold">
                      {String.fromCharCode(1040 + i)}
                    </span>
                    <span className="min-w-0">{option}</span>
                    {answered && isRight && (
                      <CheckCircle2 className="ml-auto mt-0.5 size-4 shrink-0 text-primary" />
                    )}
                    {answered && isSelected && !isRight && (
                      <XCircle className="ml-auto mt-0.5 size-4 shrink-0 text-destructive" />
                    )}
                  </button>
                );
              })}
            </div>

            {answered && (
              <div
                className={`rounded-lg border p-3 text-sm ${
                  isCorrect
                    ? "border-transparent bg-accent text-accent-foreground"
                    : "border-destructive/40 bg-destructive/5"
                }`}
              >
                <p className="font-medium">
                  {isCorrect
                    ? "Правильно!"
                    : `Неправильно. Правильна відповідь: ${q.options[q.correct]}`}
                </p>
                {q.explanation && <p className="mt-1 leading-relaxed">{q.explanation}</p>}
              </div>
            )}

            <div className="flex justify-end">
              <Button onClick={next} disabled={!answered}>
                {index + 1 < total ? "Далі" : "Завершити"}
                <ArrowRight className="size-4" />
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
