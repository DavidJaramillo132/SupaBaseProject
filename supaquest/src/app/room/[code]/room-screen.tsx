"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Challenge } from "@/components/challenge";
import { Door } from "@/components/door";
import { Header } from "@/components/header";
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
        <div className="flex items-center gap-4 text-sm sm:gap-6">
          <span className="hidden text-mute sm:inline">
            Sala <span className="font-mono text-ink">{room.code}</span>
          </span>
          <span className="flex items-center gap-1.5 text-danger" aria-label={`${room.lives} vidas de ${MAX_LIVES}`}>
            {Array.from({ length: MAX_LIVES }, (_, i) => (
              <svg key={i} width="16" height="16" viewBox="0 0 24 24" fill={i < room.lives ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10Z" />
              </svg>
            ))}
          </span>
        </div>
      }
    >
      {error && <p role="alert" className="text-danger">{error}</p>}

      {room.status === "waiting" && <Waiting code={room.code} />}

      {room.status === "playing" && (
        <div className="grid gap-6 lg:grid-cols-[380px_minmax(0,1fr)] lg:gap-10">
          <section className="flex flex-col items-center justify-center gap-5 rounded-lg border border-hairline bg-panel p-8">
            <Door open={false} />
            <div className="text-center">
              <p className="text-xs uppercase tracking-[0.14em] text-mute">
                Sala {room.currentLevel + 1} de {LEVELS.length} · {level.concept}
              </p>
              <h1 className="mt-2 text-2xl font-medium tracking-tight">{level.name}</h1>
            </div>
            <p className="text-sm text-mute">Ambos deben acertar para abrir la puerta</p>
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

function Shell({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <>
      <Header right={right} />
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-5 pb-10 pt-4 sm:px-8">{children}</main>
    </>
  );
}

function Message({ title }: { title: string }) {
  return (
    <Shell>
      <div className="flex flex-1 flex-col items-center justify-center gap-6 text-center">
        <h1 className="text-3xl font-medium tracking-tight">{title}</h1>
        <Link href="/" className="btn inline-flex h-12 items-center rounded-sm bg-primary px-6 font-medium text-on-primary hover:bg-primary-deep">
          Ver salas disponibles
        </Link>
      </div>
    </Shell>
  );
}

function Waiting({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <section className="enter flex flex-1 flex-col items-center justify-center gap-6 rounded-lg border border-hairline bg-panel px-6 py-16 text-center">
      <span className="flex items-center gap-2 text-sm text-warn">
        <span className="live-dot h-2 w-2 rounded-full bg-warn" aria-hidden="true" />
        Esperando a otro jugador
      </span>
      <h1 className="font-mono text-6xl font-semibold tracking-[0.12em] sm:text-7xl">{code}</h1>
      <p className="max-w-sm text-mute">La sala ya aparece en la lista. También puedes compartir el enlace.</p>
      <button
        type="button"
        onClick={() => {
          navigator.clipboard.writeText(window.location.href);
          setCopied(true);
        }}
        className="btn h-11 rounded-sm border border-hairline-strong px-5 text-sm hover:border-primary"
      >
        {copied ? "Enlace copiado" : "Copiar enlace"}
      </button>
    </section>
  );
}

function Ending({ won }: { won: boolean }) {
  return (
    <section className="enter flex flex-1 flex-col items-center justify-center gap-6 rounded-lg border border-hairline bg-panel px-6 py-16 text-center">
      <Door open={won} />
      <h1 className="text-4xl font-medium tracking-tight">{won ? "¡Escaparon!" : "Se acabaron las vidas."}</h1>
      <p className="max-w-md text-mute">
        {won
          ? "Superaron Postgres, Auth, RLS, Realtime y Webhooks."
          : "La puerta sigue cerrada. Creen otra sala y vuelvan a intentarlo."}
      </p>
      <Link href="/" className="btn inline-flex h-12 items-center rounded-sm bg-primary px-6 font-medium text-on-primary hover:bg-primary-deep">
        Volver a las salas
      </Link>
    </section>
  );
}
