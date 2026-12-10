"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Header } from "@/components/header";
import { LEVEL_SPRITES, Sprite } from "@/components/pixel/sprite";
import { LEVELS, MAX_PLAYERS } from "@/domain/levels";
import type { Room } from "@/domain/types";
import { usePlayer } from "@/hooks/use-player";
import { getRepository } from "@/lib/repository";

const P2 = { p: "#60a5fa", P: "#3b7fd1" };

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
            <span className="flex items-center gap-2.5 text-base text-mute">
              <Sprite name="player" scale={3} />
              <span className="hidden sm:inline">Juegas como</span>
              <strong className="font-semibold text-ink">{player.nickname}</strong>
            </span>
          )
        }
      />

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-14 px-5 pb-16 pt-6 sm:px-8 lg:pt-12">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-14">
          <section className="flex flex-col gap-7">
            <p className="enter flex items-center gap-2 text-sm uppercase tracking-[0.2em] text-primary">
              <span className="blink">▶</span> Escape room para 2 jugadores
            </p>
            <h1 className="enter text-5xl font-bold leading-[0.95] sm:text-7xl">
              Aprende Supabase
              <br />
              <span className="text-primary">escapando.</span>
            </h1>
            <p className="enter enter-2 max-w-md font-mono text-base leading-relaxed text-mute">
              5 salas, 3 vidas compartidas. Cada puerta se abre con Postgres, Auth, RLS, Realtime o Webhooks. Sin
              registro.
            </p>
            <div className="enter enter-3 pb-2">
              <button type="button" onClick={create} disabled={busy} className="px-btn w-full text-lg sm:w-auto">
                <Sprite name="plus" scale={3} colors={{ l: "currentColor" }} />
                Crear sala
              </button>
            </div>
          </section>

          <section className="px-panel flex flex-col gap-5 self-start p-5 sm:p-7" aria-labelledby="rooms-title">
            <div className="flex items-center justify-between">
              <h2 id="rooms-title" className="text-2xl font-bold">
                Salas disponibles
              </h2>
              <span className="flex items-center gap-2 text-sm text-primary">
                <span className="blink inline-block h-2.5 w-2.5 bg-primary" aria-hidden="true" />
                EN VIVO
              </span>
            </div>
            {error && (
              <p role="alert" className="text-danger">
                {error}
              </p>
            )}
            {rooms.length === 0 ? (
              <div className="flex flex-col items-center gap-4 py-10 text-center text-mute">
                <span className="bob">
                  <Sprite name="doorClosed" scale={4} />
                </span>
                <p>No hay salas abiertas. Crea la primera.</p>
              </div>
            ) : (
              <ul className="flex flex-col gap-4">
                {rooms.map((room) => (
                  <RoomRow
                    key={room.code}
                    room={room}
                    meId={player?.id}
                    onJoin={join}
                    onOpen={(c) => router.push(`/room/${c}`)}
                  />
                ))}
              </ul>
            )}
          </section>
        </div>

        <section aria-labelledby="map-title" className="flex flex-col gap-6">
          <h2 id="map-title" className="text-2xl font-bold">
            El mapa de la mazmorra
          </h2>
          <ol className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-5">
            {LEVELS.map((level, i) => (
              <li key={level.id} className="px-panel lift flex flex-col gap-4 p-5">
                <div className="flex items-start justify-between">
                  <Sprite name={LEVEL_SPRITES[level.id]} scale={4} />
                  <span className="font-mono text-sm text-mute">{String(i + 1).padStart(2, "0")}</span>
                </div>
                <div>
                  <div className="text-lg font-semibold leading-tight">{level.name}</div>
                  <div className="mt-1 font-mono text-xs text-primary">{level.concept}</div>
                </div>
              </li>
            ))}
          </ol>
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
  const level = LEVELS[room.currentLevel];
  const topic = room.status === "waiting" ? "Esperando jugador" : `Jugando en ${level.name}`;

  return (
    <li className="px-panel-flat flex items-center gap-4 px-4 py-3" style={isMine ? { ["--edge" as string]: "var(--color-warn)" } : undefined}>
      <div className="flex items-end gap-1" aria-label={`${room.players.length} de ${MAX_PLAYERS} jugadores`}>
        <Sprite name="player" scale={3} />
        <Sprite name="player" scale={3} colors={room.players.length > 1 ? P2 : { p: "#3a3a3a", P: "#2a2a2a", d: "#1c1c1c" }} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <span className="font-mono text-sm font-semibold text-primary">{room.code}</span>
          <span className="truncate font-semibold">{room.hostNickname}</span>
        </div>
        <div className="flex items-center gap-1.5 truncate text-sm text-mute">
          {room.status === "playing" && <Sprite name={LEVEL_SPRITES[level.id]} scale={1.5} />}
          {topic}
        </div>
      </div>
      {isMine ? (
        <button type="button" onClick={() => onOpen(room.code)} className="px-btn px-btn-warn text-sm">
          Volver
        </button>
      ) : isFull ? (
        <span className="px-2 text-sm text-mute">LLENA</span>
      ) : (
        <button type="button" onClick={() => onJoin(room.code)} className="px-btn text-sm">
          Unirse
        </button>
      )}
    </li>
  );
}
