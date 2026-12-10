"use client";

import { useEffect, useState } from "react";
import type { Player } from "@/domain/types";
import { getRepository } from "@/lib/repository";

export function usePlayer(): Player | null {
  const [player, setPlayer] = useState<Player | null>(null);
  useEffect(() => {
    getRepository().getCurrentPlayer().then(setPlayer);
  }, []);
  return player;
}
