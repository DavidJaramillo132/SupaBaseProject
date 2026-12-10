"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Header } from "@/components/header";
import { LEVELS, MAX_PLAYERS } from "@/domain/levels";
import type { Room } from "@/domain/types";
import { usePlayer } from "@/hooks/use-player";
import { getRepository } from "@/lib/repository";

export default function LobbyPage() {
  const router = useRouter();
  const player = usePlayer();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => getRepository().subscribeRooms(setRooms), []);

  async function create() {
    setBusy(true);
    const room = await getRepository().createRoom();
    router.push(`/room/${room.code}`);
  }

  async function join(code: string) {
    setError(null);
    try {
      await getRepository().joinRoom(code);
      router.push(`/room/${code}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo entrar a la sala.");
    }
  }

  return (
    <>
      <Header
        right={
          player && (
            <span className="text-sm text-mute">
              Juegas como <strong className="font-medium text-ink">{player.nickname}</strong>
            </span>
          )
        }
      />
      <main className="mx-auto grid w-full max-w-6xl flex-1 gap-10 px-5 pb-12 pt-6 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-14 lg:pt-14">
        <section className="flex flex-col gap-7">
          <h1 className="enter text-4xl font-medium leading-[1.08] tracking-[-0.03em] sm:text-[56px]">
            Aprende Supabase escapando de 5 salas.
          </h1>
          <p className="enter enter-2 max-w-md text-lg leading-relaxed text-mute">
            Un escape room para dos. Cada puerta se abre con un concepto real de Supabase. Sin registro: crea una
            sala o entra a una abierta.
          </p>
          <button
            type="button"
            onClick={create}
            disabled={busy}
            className="btn enter enter-3 flex h-12 w-full items-center justify-center gap-2 rounded-sm bg-primary px-6 font-medium text-on-primary hover:bg-primary-deep disabled:opacity-60 sm:w-fit"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
            Crear sala
          </button>

          <ol className="mt-2 grid gap-2" aria-label="Las 5 salas">
            {LEVELS.map((level, i) => (
              <li key={level.id} className="flex items-center gap-4 border-b border-hairline py-2.5 last:border-0">
                <span className="w-6 font-mono text-sm text-mute">{String(i + 1).padStart(2, "0")}</span>
                <span className="flex-1 font-medium">{level.name}</span>
                <span className="text-sm text-mute">{level.concept}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className="flex flex-col gap-4 self-start rounded-lg border border-hairline bg-panel p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-medium">Salas disponibles</h2>
            <span className="flex items-center gap-2 text-sm text-primary">
              <span className="live-dot h-2 w-2 rounded-full bg-primary" aria-hidden="true" />
              En vivo
            </span>
          </div>
          {error && (
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
          )}
          {rooms.length === 0 ? (
            <p className="py-10 text-center text-mute">No hay salas abiertas. Crea la primera.</p>
          ) : (
            <ul className="flex flex-col gap-2.5">
              {rooms.map((room) => (
                <RoomRow key={room.code} room={room} meId={player?.id} onJoin={join} onOpen={(c) => router.push(`/room/${c}`)} />
              ))}
            </ul>
          )}
        </section>
      </main>
    </>
  );
}

function RoomRow({
  room,
  meId,
  onJoin,
  onOpen,
}: {
  room: Room;
  meId?: string;
  onJoin: (code: string) => void;
  onOpen: (code: string) => void;
}) {
  const isMine = room.players.some((p) => p.id === meId);
  const isFull = room.players.length >= MAX_PLAYERS;
  const topic =
    room.status === "waiting"
      ? `Esperando jugador · ${room.players.length}/${MAX_PLAYERS}`
      : `Jugando en ${LEVELS[room.currentLevel].name} · ${room.players.length}/${MAX_PLAYERS}`;

  return (
    <li
      className={`flex items-center gap-4 rounded-lg border bg-canvas px-4 py-3 ${isMine ? "border-warn" : "border-hairline"}`}
    >
      <span className="w-14 font-mono font-semibold">{room.code}</span>
      <div className="min-w-0 flex-1">
        <div className="truncate font-medium">Sala de {room.hostNickname}</div>
        <div className="truncate text-sm text-mute">{topic}</div>
      </div>
      {isMine ? (
        <button type="button" onClick={() => onOpen(room.code)} className="btn h-11 rounded-sm border border-warn px-4 text-sm text-warn">
          Volver
        </button>
      ) : isFull ? (
        <span className="px-2 text-sm text-mute">Llena</span>
      ) : (
        <button
          type="button"
          onClick={() => onJoin(room.code)}
          className="btn h-11 rounded-sm bg-primary px-5 text-sm font-medium text-on-primary hover:bg-primary-deep"
        >
          Unirse
        </button>
      )}
    </li>
  );
}
