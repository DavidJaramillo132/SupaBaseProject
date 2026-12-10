import { LEVELS, MAX_LIVES, MAX_PLAYERS, POINTS_PER_LEVEL } from "./levels";
import type { AnswerResult, Player, Room } from "./types";

/** Pure game rules. Every adapter (local mock, Supabase SQL) must behave like this. */

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generateRoomCode(random: () => number = Math.random): string {
  return Array.from({ length: 4 }, () => CODE_ALPHABET[Math.floor(random() * CODE_ALPHABET.length)]).join("");
}

export function createRoom(code: string, host: Player, now: Date = new Date()): Room {
  return {
    code,
    hostId: host.id,
    hostNickname: host.nickname,
    status: "waiting",
    currentLevel: 0,
    lives: MAX_LIVES,
    players: [{ ...host, score: 0 }],
    solvedBy: [],
    createdAt: now.toISOString(),
  };
}

export class GameError extends Error {}

export function joinRoom(room: Room, player: Player): Room {
  if (room.players.some((p) => p.id === player.id)) return room;
  if (room.status !== "waiting" || room.players.length >= MAX_PLAYERS) {
    throw new GameError("La sala ya está llena.");
  }
  const players = [...room.players, { ...player, score: 0 }];
  return { ...room, players, status: players.length === MAX_PLAYERS ? "playing" : "waiting" };
}

export function submitAnswer(
  room: Room,
  playerId: string,
  optionId: string,
): { room: Room; result: AnswerResult } {
  if (room.status !== "playing") throw new GameError("La partida no está en curso.");
  if (!room.players.some((p) => p.id === playerId)) throw new GameError("No estás en esta sala.");
  if (room.solvedBy.includes(playerId)) return { room, result: { kind: "correct" } };

  const level = LEVELS[room.currentLevel];
  if (optionId !== level.correctOptionId) {
    const lives = room.lives - 1;
    return {
      room: { ...room, lives, status: lives <= 0 ? "lost" : room.status },
      result: { kind: "wrong", livesLeft: lives },
    };
  }

  const solvedBy = [...room.solvedBy, playerId];
  const players = room.players.map((p) => (p.id === playerId ? { ...p, score: p.score + POINTS_PER_LEVEL } : p));
  const everyoneSolved = room.players.every((p) => solvedBy.includes(p.id));
  if (!everyoneSolved) return { room: { ...room, players, solvedBy }, result: { kind: "correct" } };

  const isLast = room.currentLevel === LEVELS.length - 1;
  return {
    room: {
      ...room,
      players,
      solvedBy: [],
      currentLevel: isLast ? room.currentLevel : room.currentLevel + 1,
      status: isLast ? "won" : "playing",
    },
    result: { kind: "correct" },
  };
}

const ANIMALS = ["Pato", "Gato", "Zorro", "Búho", "Lobo", "Oso", "Tigre", "Panda"];
const COLORS = ["Azul", "Rojo", "Verde", "Gris", "Dorado", "Violeta"];

export function randomNickname(random: () => number = Math.random): string {
  const pick = (xs: string[]) => xs[Math.floor(random() * xs.length)];
  return `${pick(ANIMALS)} ${pick(COLORS)}`;
}
