"use client";

import { useState } from "react";
import type { AnswerResult, Level } from "@/domain/types";
import { getRepository } from "@/lib/repository";

export function Challenge({ level, code, solved }: { level: Level; code: string; solved: boolean }) {
  const [picked, setPicked] = useState<string | null>(null);
  const [result, setResult] = useState<AnswerResult | null>(null);
  const [sending, setSending] = useState(false);

  async function check() {
    if (!picked) return;
    setSending(true);
    try {
      setResult(await getRepository().submitAnswer(code, picked));
    } finally {
      setSending(false);
    }
  }

  const done = solved || result?.kind === "correct";

  return (
    <section className="flex min-w-0 flex-col gap-5">
      <p className="text-xl leading-snug font-medium sm:text-2xl">{level.prompt}</p>
      {level.snippet && (
        <pre className="overflow-x-auto rounded-sm border border-hairline bg-panel px-4 py-3 font-mono text-sm text-mute">
          {level.snippet}
        </pre>
      )}

      <fieldset className="flex flex-col gap-2.5" disabled={done}>
        <legend className="sr-only">Opciones</legend>
        {level.options.map((opt, i) => {
          const isPicked = picked === opt.id;
          const wrong = isPicked && result?.kind === "wrong";
          const tone = wrong
            ? "border-danger bg-[#2a1d1d]"
            : isPicked
              ? "border-primary bg-[#1f2a24]"
              : "border-hairline bg-panel hover:border-hairline-strong";
          return (
            <label key={opt.id} className={`lift flex min-h-14 cursor-pointer items-center gap-4 rounded-lg border-2 px-4 py-3 ${tone}`}>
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
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-sm bg-hairline text-sm font-medium">
                {String.fromCharCode(65 + i)}
              </span>
              <span className="font-mono text-[15px] break-words">{opt.label}</span>
            </label>
          );
        })}
      </fieldset>

      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={check}
          disabled={!picked || sending || done}
          className="btn h-12 w-full rounded-sm bg-primary px-7 font-medium text-on-primary hover:bg-primary-deep disabled:opacity-50 sm:w-auto"
        >
          Comprobar respuesta
        </button>
        <p aria-live="polite" className="text-[15px]">
          {done && <span className="text-primary">Correcto. {level.explanation}</span>}
          {result?.kind === "wrong" && <span className="text-danger">Incorrecto: pierden una vida. Prueba otra opción.</span>}
        </p>
      </div>
    </section>
  );
}
