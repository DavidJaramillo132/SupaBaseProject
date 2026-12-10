import { MAX_PLAYERS } from "@/domain/levels";
import type { Room } from "@/domain/types";

export function PlayersBar({ room, meId }: { room: Room; meId: string }) {
  const slots = Array.from({ length: MAX_PLAYERS }, (_, i) => room.players[i] ?? null);
  return (
    <section aria-label="Jugadores" className="grid gap-3 sm:grid-cols-2">
      {slots.map((p, i) => {
        const isMe = p?.id === meId;
        const status = !p
          ? "Esperando…"
          : room.status !== "playing"
            ? `${p.score} XP`
            : room.solvedBy.includes(p.id)
              ? `Ya acertó · ${p.score} XP`
              : `Pensando… · ${p.score} XP`;
        return (
          <div key={p?.id ?? i} className="flex items-center gap-3.5 rounded-lg border border-hairline bg-panel px-4 py-3">
            <span
              className={`flex h-10 w-10 items-center justify-center rounded-sm text-sm font-semibold ${
                !p ? "bg-hairline text-mute" : isMe ? "bg-primary text-on-primary" : "bg-p2 text-[#0b1e33]"
              }`}
            >
              {isMe ? "TÚ" : `J${i + 1}`}
            </span>
            <div className="min-w-0 flex-1">
              <div className="truncate font-medium">{p ? p.nickname : "Libre"}</div>
              <div className="text-sm text-mute">{status}</div>
            </div>
          </div>
        );
      })}
    </section>
  );
}
