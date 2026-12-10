"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import { randomNickname } from "@/domain/game";
import type { GameRepository, Unsubscribe } from "@/ports/game-repository";
import type { AnswerResult, Player, Room, RoomPlayer, RoomStatus } from "@/domain/types";
import { getSupabaseClient } from "./supabase-client";

export interface RoomViewRow {
  code: string;
  host_id: string;
  host_nickname: string;
  status: RoomStatus;
  current_level: number;
  lives: number;
  solved_by: string[];
  created_at: string;
  players: Array<Pick<RoomPlayer, "id" | "nickname" | "score">>;
}

interface PlayerRow {
  id: string;
  nickname: string;
}

export function mapRoomRow(row: RoomViewRow): Room {
  return {
    code: row.code,
    hostId: row.host_id,
    hostNickname: row.host_nickname,
    status: row.status,
    currentLevel: row.current_level,
    lives: row.lives,
    solvedBy: row.solved_by ?? [],
    createdAt: row.created_at,
    players: (row.players ?? []).map((player) => ({
      id: player.id,
      nickname: player.nickname,
      score: player.score,
    })),
  };
}

function throwIfError(error: { message: string } | null): void {
  if (error) throw new Error(error.message);
}

function requireRoom(data: RoomViewRow | RoomViewRow[] | null): Room {
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) throw new Error("Supabase did not return a room.");
  return mapRoomRow(row);
}

export class SupabaseGameRepository implements GameRepository {
  constructor(private readonly supabase: SupabaseClient = getSupabaseClient()) {}

  async getCurrentPlayer(): Promise<Player> {
    const { data: sessionData, error: sessionError } = await this.supabase.auth.getSession();
    throwIfError(sessionError);

    let userId = sessionData.session?.user.id;
    if (!userId) {
      const { data, error } = await this.supabase.auth.signInAnonymously();
      throwIfError(error);
      userId = data.user?.id;
    }
    if (!userId) throw new Error("Supabase did not return an authenticated user.");

    const { data: existing, error: readError } = await this.supabase
      .from("players")
      .select("id, nickname")
      .eq("id", userId)
      .maybeSingle();
    throwIfError(readError);
    if (existing) return existing as PlayerRow;

    const { data: player, error: upsertError } = await this.supabase
      .from("players")
      .upsert({ id: userId, nickname: randomNickname() })
      .select("id, nickname")
      .single();
    throwIfError(upsertError);
    if (!player) throw new Error("Supabase did not return the player profile.");
    return player as PlayerRow;
  }

  async listRooms(): Promise<Room[]> {
    const { data, error } = await this.supabase
      .from("rooms_view")
      .select("*")
      .in("status", ["waiting", "playing"])
      .order("created_at", { ascending: false });
    throwIfError(error);
    return ((data ?? []) as RoomViewRow[]).map(mapRoomRow);
  }

  subscribeRooms(onChange: (rooms: Room[]) => void): Unsubscribe {
    const refresh = () => {
      void this.listRooms().then(onChange).catch((error: unknown) => {
        console.error("Failed to refresh Supabase rooms.", error);
      });
    };
    const channel = this.supabase
      .channel("lobby")
      .on("postgres_changes", { event: "*", schema: "public", table: "rooms" }, refresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "room_players" }, refresh)
      .subscribe();
    return () => {
      void this.supabase.removeChannel(channel);
    };
  }

  async createRoom(): Promise<Room> {
    const { data, error } = await this.supabase.rpc("create_room");
    throwIfError(error);
    return requireRoom(data as RoomViewRow | RoomViewRow[] | null);
  }

  async joinRoom(code: string): Promise<Room> {
    const { data, error } = await this.supabase.rpc("join_room", { p_code: code });
    throwIfError(error);
    return requireRoom(data as RoomViewRow | RoomViewRow[] | null);
  }

  async getRoom(code: string): Promise<Room | null> {
    const { data, error } = await this.supabase.from("rooms_view").select("*").eq("code", code).maybeSingle();
    throwIfError(error);
    return data ? mapRoomRow(data as RoomViewRow) : null;
  }

  subscribeRoom(code: string, onChange: (room: Room) => void): Unsubscribe {
    const refresh = () => {
      void this.getRoom(code).then((room) => {
        if (room) onChange(room);
      }).catch((error: unknown) => {
        console.error(`Failed to refresh Supabase room ${code}.`, error);
      });
    };
    const channel = this.supabase
      .channel(`room:${code}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "rooms", filter: `code=eq.${code}` }, refresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "room_players", filter: `room_code=eq.${code}` }, refresh)
      .subscribe();
    return () => {
      void this.supabase.removeChannel(channel);
    };
  }

  async submitAnswer(code: string, optionId: string): Promise<AnswerResult> {
    const { data, error } = await this.supabase.rpc("submit_answer", { p_code: code, p_option: optionId });
    throwIfError(error);
    if (!data || typeof data !== "object" || !("kind" in data)) {
      throw new Error("Supabase returned an invalid answer result.");
    }
    if (data.kind === "correct") return { kind: "correct" };
    if (data.kind === "wrong" && "livesLeft" in data && typeof data.livesLeft === "number") {
      return { kind: "wrong", livesLeft: data.livesLeft };
    }
    throw new Error("Supabase returned an invalid answer result.");
  }
}
