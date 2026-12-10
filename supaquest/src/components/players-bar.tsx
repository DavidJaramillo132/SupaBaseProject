import { MAX_PLAYERS } from "@/domain/levels";
import type { Room } from "@/domain/types";
import { Sprite } from "./pixel/sprite";

const P2 = { p: "#60a5fa", P: "#3b7fd1" };
const EMPTY = { p: "#3a3a3a", P: "#2a2a2a", d: "#1c1c1c" };

export function PlayersBar({ room, meId }: { room: Room; meId: string }) {
  const slots = Array.from({ length: MAX_PLAYERS }, (_, i) => room.players[i] ?? null);
  return (
    <section aria-label="Jugadores" className="grid gap-6 sm:grid-cols-2">
      {slots.map((p, i) => {
        const isMe = p?.id === meId;
        const solved = !!p && room.solvedBy.includes(p.id);
        const status = !p
          ? "Esperando…"
          : room.status === "waiting"
            ? "En la sala"
            : room.status === "won"
              ? "Escapó"
              : room.status === "lost"
                ? "Atrapado"
                : solved
              ? "Ya acertó"
              : "Pensando…";
        return (
          <div key={p?.id ?? i} className="px-panel flex items-center gap-4 px-5 py-4">
            <span className={solved ? "bob" : undefined}>
              <Sprite name="player" scale={5} colors={!p ? EMPTY : i === 0 ? undefined : P2} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="truncate text-lg font-semibold">{p ? p.nickname : "Libre"}</span>
                {isMe && <span className="bg-primary px-1.5 text-xs font-bold text-on-primary">TÚ</span>}
              </div>
              <div className={`text-sm ${solved ? "text-primary" : "text-mute"}`}>{status}</div>
            </div>
            {p && <span className="font-mono text-sm text-warn">{p.score} XP</span>}
          </div>
        );
      })}
    </section>
  );
}
