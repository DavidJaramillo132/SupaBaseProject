export function Door({ open }: { open: boolean }) {
  const stroke = open ? "var(--color-primary)" : "#525252";
  return (
    <svg width="180" height="212" viewBox="0 0 220 260" role="img" aria-label={open ? "Puerta abierta" : "Puerta cerrada"}>
      <rect x="10" y="10" width="200" height="240" rx="100" fill="#232323" stroke="var(--color-hairline)" strokeWidth="4" />
      <rect x="40" y="50" width="140" height="200" rx="70" fill={open ? "#0f2a1f" : "#1e1e1e"} stroke={stroke} strokeWidth="4" />
      <g className={open ? "door-open" : undefined}>
        <rect x="40" y="50" width="140" height="200" rx="70" fill="#1e1e1e" stroke={stroke} strokeWidth="4" />
        <rect x="92" y="130" width="36" height="44" rx="6" fill="none" stroke={stroke} strokeWidth="4" />
        <path d="M100 130v-12a10 10 0 0 1 20 0v12" fill="none" stroke={stroke} strokeWidth="4" />
      </g>
    </svg>
  );
}
