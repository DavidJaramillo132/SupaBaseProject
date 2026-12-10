import type { Level } from "./types";

export const LEVELS: Level[] = [
  {
    id: "database",
    name: "Database Dungeon",
    concept: "PostgreSQL",
    prompt: "Necesitas guardar los puntos de cada jugador. ¿Qué tabla es la correcta?",
    options: [
      { id: "a", label: "scores (id, player_id references players, points int)" },
      { id: "b", label: "scores (data text)  -- todo en un JSON de texto" },
      { id: "c", label: "players (score1, score2, score3)" },
    ],
    correctOptionId: "a",
    explanation: "Una fila por puntuación y una foreign key hacia el jugador: así se modela en Postgres.",
  },
  {
    id: "auth",
    name: "Auth Gate",
    concept: "Supabase Auth",
    prompt: "Quieres que la gente juegue sin registrarse, pero que cada uno tenga identidad. ¿Qué usas?",
    options: [
      { id: "a", label: "Guardar una contraseña en localStorage" },
      { id: "b", label: "supabase.auth.signInAnonymously()" },
      { id: "c", label: "Usar la service_role key en el navegador" },
    ],
    correctOptionId: "b",
    explanation: "El inicio de sesión anónimo da un auth.uid() real sin pedir email. La service_role nunca va al cliente.",
  },
  {
    id: "rls",
    name: "RLS Vault",
    concept: "Row Level Security",
    prompt:
      "Una puerta protege los datos de cada usuario. ¿Qué política permite que cada persona vea únicamente sus propios registros?",
    snippet: 'create policy "own rows" on tasks for select ______;',
    options: [
      { id: "a", label: "using (auth.uid() = user_id)" },
      { id: "b", label: "using (true)" },
      { id: "c", label: "using (user_id is not null)" },
    ],
    correctOptionId: "a",
    explanation: "auth.uid() es el usuario de la sesión: solo pasan las filas cuyo user_id coincide.",
  },
  {
    id: "realtime",
    name: "Realtime Bridge",
    concept: "Supabase Realtime",
    prompt: "Dos jugadores deben ver la respuesta del otro al instante. ¿Qué haces?",
    options: [
      { id: "a", label: "Un setInterval que pide los datos cada 10 segundos" },
      { id: "b", label: "Recargar la página cuando el otro avise" },
      { id: "c", label: "supabase.channel('room:QX7K').on('postgres_changes', …).subscribe()" },
    ],
    correctOptionId: "c",
    explanation: "Realtime envía los cambios de la tabla por WebSocket en cuanto ocurren.",
  },
  {
    id: "webhooks",
    name: "Webhook Boss",
    concept: "Database Webhooks + Edge Functions",
    prompt: "Cada vez que entra un jugador nuevo en la tabla players, quieres darle un premio. ¿Qué configuras?",
    options: [
      { id: "a", label: "Un Database Webhook en INSERT de players que llama a una Edge Function" },
      { id: "b", label: "Un botón en el panel que alguien pulsa cada día" },
      { id: "c", label: "Un DELETE programado sobre players" },
    ],
    correctOptionId: "a",
    explanation: "El webhook reacciona al evento de Postgres y la Edge Function ejecuta la lógica.",
  },
];

export const MAX_LIVES = 3;
export const MAX_PLAYERS = 2;
export const POINTS_PER_LEVEL = 50;
