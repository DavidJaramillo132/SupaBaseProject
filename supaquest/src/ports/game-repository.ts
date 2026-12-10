import type { AnswerResult, Player, Room } from "@/domain/types";

export type Unsubscribe = () => void;

/**
 * The only contract the UI depends on.
 * - LocalGameRepository: in-browser mock (two tabs = two players).
 * - SupabaseGameRepository: to be implemented, see docs/SUPABASE.md.
 */
export interface GameRepository {
  /** Returns the current player, creating an anonymous identity if needed. No login UI. */
  getCurrentPlayer(): Promise<Player>;

  /** Rooms with status "waiting" or "playing", newest first. */
  listRooms(): Promise<Room[]>;
  subscribeRooms(onChange: (rooms: Room[]) => void): Unsubscribe;

  createRoom(): Promise<Room>;
  joinRoom(code: string): Promise<Room>;

  getRoom(code: string): Promise<Room | null>;
  subscribeRoom(code: string, onChange: (room: Room) => void): Unsubscribe;

  submitAnswer(code: string, optionId: string): Promise<AnswerResult>;
}
