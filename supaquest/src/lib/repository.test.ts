import { afterEach, describe, expect, it } from "vitest";
import { isSupabaseConfigured } from "@/adapters/supabase/supabase-client";
import { SupabaseGameRepository } from "@/adapters/supabase/supabase-game-repository";
import { LocalGameRepository } from "@/adapters/local/local-game-repository";
import { createRepository } from "./repository";

describe("getRepository", () => {
  const originalUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const originalAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  afterEach(() => {
    if (originalUrl === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    else process.env.NEXT_PUBLIC_SUPABASE_URL = originalUrl;
    if (originalAnonKey === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    else process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = originalAnonKey;
  });

  it("keeps the local repository when Supabase is not configured", () => {
    expect(createRepository(false)).toBeInstanceOf(LocalGameRepository);
  });

  it("selects the Supabase repository when configured", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "public-anon-key";
    expect(createRepository(true)).toBeInstanceOf(SupabaseGameRepository);
  });

  it("requires both public environment variables", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    expect(isSupabaseConfigured()).toBe(false);

    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "public-anon-key";
    expect(isSupabaseConfigured()).toBe(true);
  });
});
