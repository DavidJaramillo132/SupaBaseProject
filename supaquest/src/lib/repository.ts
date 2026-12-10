"use client";

import { LocalGameRepository } from "@/adapters/local/local-game-repository";
import { SupabaseGameRepository } from "@/adapters/supabase/supabase-game-repository";
import { getSupabaseClient, isSupabaseConfigured } from "@/adapters/supabase/supabase-client";
import type { GameRepository } from "@/ports/game-repository";

let instance: GameRepository | null = null;

export function createRepository(useSupabase: boolean): GameRepository {
  return useSupabase
    ? new SupabaseGameRepository(getSupabaseClient())
    : new LocalGameRepository();
}

/**
 * Single place that picks the backend.
 * Supabase is selected only when both public configuration values are present.
 * Otherwise, the local mock remains available without external setup.
 */
export function getRepository(): GameRepository {
  if (!instance) {
    instance = createRepository(isSupabaseConfigured());
  }
  return instance;
}
