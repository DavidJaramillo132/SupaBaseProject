export type PlayerId = string;

export interface Player {
  id: PlayerId;
  nickname: string;
}

export type RoomStatus = "waiting" | "playing" | "won" | "lost";

export interface RoomPlayer extends Player {
  score: number;
}

export interface Room {
  code: string;
  hostId: PlayerId;
  hostNickname: string;
  status: RoomStatus;
  /** Zero-based index into LEVELS. */
  currentLevel: number;
  /** Lives are shared by both players. */
  lives: number;
  players: RoomPlayer[];
  /** Players who already answered the current level correctly. */
  solvedBy: PlayerId[];
  createdAt: string;
}

export interface Option {
  id: string;
  label: string;
}

export interface Level {
  id: string;
  name: string;
  concept: string;
  prompt: string;
  /** Optional SQL / code snippet shown under the prompt. */
  snippet?: string;
  options: Option[];
  correctOptionId: string;
  explanation: string;
}

export type AnswerResult =
  | { kind: "correct" }
  | { kind: "wrong"; livesLeft: number };
