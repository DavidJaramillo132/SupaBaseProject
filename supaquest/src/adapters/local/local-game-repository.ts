import { createRoom, GameError, generateRoomCode, joinRoom, randomNickname, submitAnswer } from "@/domain/game";
import type { AnswerResult, Player, Room } from "@/domain/types";
import type { GameRepository, Unsubscribe } from "@/ports/game-repository";

/**
 * Browser-only mock of the Supabase backend.
 * - Identity lives in sessionStorage, so each tab is a different player.
 * - Rooms live in localStorage and changes are broadcast to other tabs.
 */
const ROOMS_KEY = "supaquest:rooms";
const PLAYER_KEY = "supaquest:player";
const CHANNEL = "supaquest";

type RoomMap = Record<string, Room>;

export class LocalGameRepository implements GameRepository {
  private channel: BroadcastChannel | null =
    typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel(CHANNEL);
  private listeners = new Set<() => void>();

  constructor() {
    this.channel?.addEventListener("message", () => this.emit());
    if (typeof window !== "undefined") {
      window.addEventListener("storage", (e) => e.key === ROOMS_KEY && this.emit());
    }
  }

  async getCurrentPlayer(): Promise<Player> {
    const saved = sessionStorage.getItem(PLAYER_KEY);
    if (saved) return JSON.parse(saved) as Player;
    const player: Player = { id: crypto.randomUUID(), nickname: randomNickname() };
    sessionStorage.setItem(PLAYER_KEY, JSON.stringify(player));
    return player;
  }

  async listRooms(): Promise<Room[]> {
    return Object.values(this.read())
      .filter((r) => r.status === "waiting" || r.status === "playing")
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  subscribeRooms(onChange: (rooms: Room[]) => void): Unsubscribe {
    return this.listen(async () => onChange(await this.listRooms()));
  }

  async createRoom(): Promise<Room> {
    const me = await this.getCurrentPlayer();
    const rooms = this.read();
    let code = generateRoomCode();
    while (rooms[code]) code = generateRoomCode();
    const room = createRoom(code, me);
    this.write({ ...rooms, [code]: room });
    return room;
  }

  async joinRoom(code: string): Promise<Room> {
    const me = await this.getCurrentPlayer();
    const rooms = this.read();
    const room = rooms[code];
    if (!room) throw new GameError("La sala no existe.");
    const next = joinRoom(room, me);
    this.write({ ...rooms, [code]: next });
    return next;
  }

  async getRoom(code: string): Promise<Room | null> {
    return this.read()[code] ?? null;
  }

  subscribeRoom(code: string, onChange: (room: Room) => void): Unsubscribe {
    return this.listen(async () => {
      const room = await this.getRoom(code);
      if (room) onChange(room);
    });
  }

  async submitAnswer(code: string, optionId: string): Promise<AnswerResult> {
    const me = await this.getCurrentPlayer();
    const rooms = this.read();
    const room = rooms[code];
    if (!room) throw new GameError("La sala no existe.");
    const { room: next, result } = submitAnswer(room, me.id, optionId);
    this.write({ ...rooms, [code]: next });
    return result;
  }

  private read(): RoomMap {
    const raw = localStorage.getItem(ROOMS_KEY);
    return raw ? (JSON.parse(raw) as RoomMap) : {};
  }

  private write(rooms: RoomMap) {
    localStorage.setItem(ROOMS_KEY, JSON.stringify(rooms));
    this.channel?.postMessage("changed");
    this.emit();
  }

  private listen(fn: () => void): Unsubscribe {
    this.listeners.add(fn);
    fn();
    return () => this.listeners.delete(fn);
  }

  private emit() {
    this.listeners.forEach((fn) => fn());
  }
}
