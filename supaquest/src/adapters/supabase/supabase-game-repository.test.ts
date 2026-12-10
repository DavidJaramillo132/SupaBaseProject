import { describe, expect, it } from "vitest";
import { mapRoomRow, type RoomViewRow } from "./supabase-game-repository";

describe("mapRoomRow", () => {
  it("maps the view row and ordered member data to the domain room", () => {
    const row: RoomViewRow = {
      code: "QX7K",
      host_id: "player-1",
      host_nickname: "Pato Azul",
      status: "playing",
      current_level: 2,
      lives: 2,
      solved_by: ["player-2"],
      created_at: "2026-12-10T12:00:00.000Z",
      players: [
        { id: "player-1", nickname: "Pato Azul", score: 50 },
        { id: "player-2", nickname: "Gato Verde", score: 100 },
      ],
    };

    expect(mapRoomRow(row)).toEqual({
      code: "QX7K",
      hostId: "player-1",
      hostNickname: "Pato Azul",
      status: "playing",
      currentLevel: 2,
      lives: 2,
      solvedBy: ["player-2"],
      createdAt: "2026-12-10T12:00:00.000Z",
      players: [
        { id: "player-1", nickname: "Pato Azul", score: 50 },
        { id: "player-2", nickname: "Gato Verde", score: 100 },
      ],
    });
  });
});
