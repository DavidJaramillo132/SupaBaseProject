"use client";

import { LocalGameRepository } from "@/adapters/local/local-game-repository";
import type { GameRepository } from "@/ports/game-repository";

let instance: GameRepository | null = null;

/**
 * Single place that picks the backend.
 * TODO(supabase): when NEXT_PUBLIC_SUPABASE_URL is set, return new SupabaseGameRepository()
 * (see docs/SUPABASE.md). Until then the local mock is used.
 */
export function getRepository(): GameRepository {
  if (!instance) instance = new LocalGameRepository();
  return instance;
}
