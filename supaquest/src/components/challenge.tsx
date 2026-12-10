"use client";

import { useState } from "react";
import type { AnswerResult, Level } from "@/domain/types";
import { getRepository } from "@/lib/repository";

export function Challenge({ level, code, solved }: { level: Level; code: string; solved: boolean }) {
  const [picked, setPicked] = useState<string | null>(null);
  const [result, setResult] = useState<AnswerResult | null>(null);
  const [sending, setSending] = useState(false);
  const [attempt, setAttempt] = useState(0);

  async function check() {
    if (!picked) return;
    setSending(true);
    try {
      const r = await getRepository().submitAnswer(code, picked);
      setResult(r);
      setAttempt((n) => n + 1);
    } finally {
      setSending(false);
    }
  }

  const done = solved || result?.kind === "correct";
  const wrongNow = result?.kind === "wrong";

  return (
    <section className="flex min-w-0 flex-col gap-6">
      <p className="text-2xl font-semibold leading-snug sm:text-3xl">{level.prompt}</p>
      {level.snippet && (
        <pre className="px-panel-flat overflow-x-auto px-4 py-3 font-mono text-sm text-mute">{level.snippet}</pre>
      )}

      <fieldset key={wrongNow ? attempt : "steady"} className={`flex flex-col gap-4 ${wrongNow ? "shake" : ""}`} disabled={done}>
        <legend className="sr-only">Opciones</legend>
        {level.options.map((opt, i) => {
          const isPicked = picked === opt.id;
          const edge = isPicked && wrongNow ? "var(--color-danger)" : isPicked ? "var(--color-primary)" : undefined;
          const bg = isPicked && wrongNow ? "#2a1d1d" : isPicked ? "#16281f" : undefined;
          return (
            <label
              key={opt.id}
              className="px-panel-flat lift flex min-h-14 cursor-pointer items-center gap-4 px-4 py-3"
              style={edge ? { ["--edge" as string]: edge, background: bg } : undefined}
            >
              <input
                type="radio"
                name="option"
                value={opt.id}
                checked={isPicked}
                onChange={() => {
                  setPicked(opt.id);
                  setResult(null);
                }}
                className="sr-only"
              />
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center text-base font-bold ${
                  isPicked ? "bg-primary text-on-primary" : "bg-hairline text-ink"
                }`}
              >
                {String.fromCharCode(65 + i)}
              </span>
              <span className="font-mono text-[15px] break-words">{opt.label}</span>
            </label>
          );
        })}
      </fieldset>

      <div className="flex flex-col gap-5 pt-1 sm:flex-row sm:items-center">
        <button type="button" onClick={check} disabled={!picked || sending || done} className="px-btn w-full text-lg sm:w-auto">
          Comprobar respuesta
        </button>
        <p aria-live="polite" className="text-base">
          {done && <span className="text-primary">¡Correcto! {level.explanation}</span>}
          {wrongNow && <span className="text-danger">Incorrecto: −1 vida. Prueba otra opción.</span>}
        </p>
      </div>
    </section>
  );
}
