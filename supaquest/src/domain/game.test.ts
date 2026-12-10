import { describe, expect, it } from "vitest";
import { createRoom, GameError, generateRoomCode, joinRoom, submitAnswer } from "./game";
import { LEVELS, MAX_LIVES } from "./levels";
import type { Room } from "./types";

const ana = { id: "ana", nickname: "Pato Azul" };
const beto = { id: "beto", nickname: "Gato Rojo" };
const carla = { id: "carla", nickname: "Zorro Gris" };

function playing(): Room {
  return joinRoom(createRoom("ABCD", ana), beto);
}

const right = (level: number) => LEVELS[level].correctOptionId;
const wrong = (level: number) => LEVELS[level].options.find((o) => o.id !== right(level))!.id;

describe("rooms", () => {
  it("creates a waiting room with the host, 3 lives and level 0", () => {
    const room = createRoom("ABCD", ana);
    expect(room).toMatchObject({ code: "ABCD", hostId: "ana", status: "waiting", lives: MAX_LIVES, currentLevel: 0 });
    expect(room.players).toEqual([{ ...ana, score: 0 }]);
  });

  it("starts playing when the second player joins", () => {
    expect(playing().status).toBe("playing");
  });

  it("joining twice is a no-op", () => {
    const room = createRoom("ABCD", ana);
    expect(joinRoom(room, ana)).toBe(room);
  });

  it("rejects a third player", () => {
    expect(() => joinRoom(playing(), carla)).toThrow(new GameError("La sala ya está llena."));
  });

  it("generates 4-character codes without ambiguous characters", () => {
    expect(generateRoomCode()).toMatch(/^[A-HJ-NP-Z2-9]{4}$/);
  });
});

describe("answers", () => {
  it("a wrong answer costs one shared life", () => {
    const { room, result } = submitAnswer(playing(), "ana", wrong(0));
    expect(result).toEqual({ kind: "wrong", livesLeft: MAX_LIVES - 1 });
    expect(room.lives).toBe(MAX_LIVES - 1);
    expect(room.status).toBe("playing");
  });

  it("losing every life ends the game", () => {
    let room = playing();
    for (let i = 0; i < MAX_LIVES; i++) room = submitAnswer(room, "ana", wrong(0)).room;
    expect(room.status).toBe("lost");
  });

  it("the level only advances when both players are right", () => {
    let room = submitAnswer(playing(), "ana", right(0)).room;
    expect(room.currentLevel).toBe(0);
    expect(room.solvedBy).toEqual(["ana"]);
    expect(room.players.find((p) => p.id === "ana")!.score).toBe(50);

    room = submitAnswer(room, "beto", right(0)).room;
    expect(room.currentLevel).toBe(1);
    expect(room.solvedBy).toEqual([]);
  });

  it("answering again after solving does not add points", () => {
    const once = submitAnswer(playing(), "ana", right(0)).room;
    const twice = submitAnswer(once, "ana", right(0)).room;
    expect(twice).toBe(once);
  });

  it("solving the last level wins", () => {
    let room = playing();
    for (let level = 0; level < LEVELS.length; level++) {
      room = submitAnswer(room, "ana", right(level)).room;
      room = submitAnswer(room, "beto", right(level)).room;
    }
    expect(room.status).toBe("won");
    expect(room.players.map((p) => p.score)).toEqual([250, 250]);
  });

  it("rejects answers from outsiders and outside a running game", () => {
    expect(() => submitAnswer(playing(), "carla", right(0))).toThrow("No estás en esta sala.");
    expect(() => submitAnswer(createRoom("ABCD", ana), "ana", right(0))).toThrow("La partida no está en curso.");
  });
});
