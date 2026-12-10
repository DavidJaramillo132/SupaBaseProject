"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Challenge } from "@/components/challenge";
import { Door } from "@/components/door";
import { Header } from "@/components/header";
import { LEVEL_SPRITES, Sprite } from "@/components/pixel/sprite";
import { PlayersBar } from "@/components/players-bar";
import { LEVELS, MAX_LIVES, MAX_PLAYERS } from "@/domain/levels";
import type { Room } from "@/domain/types";
import { usePlayer } from "@/hooks/use-player";
import { getRepository } from "@/lib/repository";

export function RoomScreen() {
  const { code } = useParams<{ code: string }>();
  const player = usePlayer();
  const [room, setRoom] = useState<Room | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const repo = getRepository();
    repo.getRoom(code).then((r) => setRoom(r));
    return repo.subscribeRoom(code, setRoom);
  }, [code]);

  // Direct entry: opening a waiting room's link joins it, no extra step.
  useEffect(() => {
    if (!room || !player) return;
    const inside = room.players.some((p) => p.id === player.id);
    if (!inside && room.status === "waiting" && room.players.length < MAX_PLAYERS) {
      getRepository()
        .joinRoom(code)
        .catch((e) => setError(e instanceof Error ? e.message : "No se pudo entrar."));
    }
  }, [room, player, code]);

  if (room === undefined || !player) return <Shell>{null}</Shell>;
  if (room === null) return <Message title="Esta sala no existe." />;

  const isMember = room.players.some((p) => p.id === player.id);
  if (!isMember && room.status !== "waiting") return <Message title="Esta sala ya está llena." />;

  const level = LEVELS[room.currentLevel];

  return (
    <Shell
      right={
        <div className="flex items-center gap-5">
          <span className="hidden font-mono text-sm text-mute sm:inline">
            SALA <span className="text-ink">{room.code}</span>
          </span>
          <span className="flex items-center gap-1.5" role="img" aria-label={`${room.lives} vidas de ${MAX_LIVES}`}>
            {Array.from({ length: MAX_LIVES }, (_, i) => (
              <Sprite key={i} name={i < room.lives ? "heart" : "heartEmpty"} scale={3} />
            ))}
          </span>
        </div>
      }
    >
      {error && (
        <p role="alert" className="text-danger">
          {error}
        </p>
      )}

      {room.status === "playing" && <Progress current={room.currentLevel} />}

      {room.status === "waiting" && <Waiting code={room.code} />}

      {room.status === "playing" && (
        <div className="grid gap-10 lg:grid-cols-[360px_minmax(0,1fr)] lg:gap-12">
          <section className="px-panel flex flex-col items-center justify-center gap-6 p-8">
            <Door open={false} />
            <div className="text-center">
              <p className="flex items-center justify-center gap-2 font-mono text-xs uppercase tracking-[0.14em] text-primary">
                <Sprite name={LEVEL_SPRITES[level.id]} scale={2} />
                {level.concept}
              </p>
              <h1 className="mt-3 text-3xl font-bold">{level.name}</h1>
            </div>
            <p className="text-center text-sm text-mute">Ambos deben acertar para abrir la puerta</p>
          </section>
          <Challenge key={level.id} level={level} code={room.code} solved={room.solvedBy.includes(player.id)} />
        </div>
      )}

      {room.status === "won" && <Ending won />}
      {room.status === "lost" && <Ending won={false} />}

      <PlayersBar room={room} meId={player.id} />
    </Shell>
  );
}

function Progress({ current }: { current: number }) {
  return (
    <ol className="flex items-center gap-2" aria-label={`Sala ${current + 1} de ${LEVELS.length}`}>
      {LEVELS.map((l, i) => {
        const state = i < current ? "done" : i === current ? "now" : "next";
        return (
          <li key={l.id} className="flex flex-1 items-center gap-2">
            <span
              className={`flex h-11 w-11 shrink-0 items-center justify-center ${
                state === "now" ? "bg-primary/15 outline-3 outline-primary" : state === "done" ? "bg-primary/10" : "bg-panel opacity-40"
              }`}
              title={l.name}
            >
              <Sprite name={LEVEL_SPRITES[l.id]} scale={2.5} />
            </span>
            {i < LEVELS.length - 1 && (
              <span className={`h-1 flex-1 ${i < current ? "bg-primary" : "bg-hairline"}`} aria-hidden="true" />
            )}
          </li>
        );
      })}
    </ol>
  );
}

function Shell({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <>
      <Header right={right} />
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-10 px-5 pb-14 pt-4 sm:px-8">{children}</main>
    </>
  );
}

function Message({ title }: { title: string }) {
  return (
    <Shell>
      <div className="flex flex-1 flex-col items-center justify-center gap-8 text-center">
        <Door open={false} scale={8} />
        <h1 className="text-4xl font-bold">{title}</h1>
        <Link href="/" className="px-btn text-lg no-underline">
          Ver salas disponibles
        </Link>
      </div>
    </Shell>
  );
}

function Waiting({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <section className="px-panel enter flex flex-1 flex-col items-center justify-center gap-7 px-6 py-16 text-center">
      <div className="flex items-end gap-6">
        <span className="bob">
          <Sprite name="player" scale={7} />
        </span>
        <Door open={false} scale={8} />
        <span className="opacity-40">
          <Sprite name="player" scale={7} colors={{ p: "#3a3a3a", P: "#2a2a2a", d: "#1c1c1c" }} />
        </span>
      </div>
      <p className="flex items-center gap-2 text-warn">
        <span className="blink">▶</span> Esperando a otro jugador
      </p>
      <h1 className="font-mono text-6xl font-semibold tracking-[0.2em] text-primary sm:text-7xl">{code}</h1>
      <p className="max-w-sm text-mute">La sala ya aparece en la lista. También puedes compartir el enlace.</p>
      <button
        type="button"
        onClick={() => {
          navigator.clipboard.writeText(window.location.href);
          setCopied(true);
        }}
        className="px-btn px-btn-ghost"
      >
        {copied ? "Enlace copiado" : "Copiar enlace"}
      </button>
    </section>
  );
}

function Ending({ won }: { won: boolean }) {
  return (
    <section className="px-panel enter flex flex-1 flex-col items-center justify-center gap-7 px-6 py-16 text-center">
      <Door open={won} />
      <h1 className={`text-5xl font-bold ${won ? "text-primary" : "text-danger"}`}>
        {won ? "¡Escaparon!" : "Game over"}
      </h1>
      <p className="max-w-md text-mute">
        {won
          ? "Superaron Postgres, Auth, RLS, Realtime y Webhooks."
          : "Se acabaron las vidas. Creen otra sala y vuelvan a intentarlo."}
      </p>
      <Link href="/" className="px-btn text-lg no-underline">
        Volver a las salas
      </Link>
    </section>
  );
}
