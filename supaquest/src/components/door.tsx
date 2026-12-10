import { Sprite } from "./pixel/sprite";

export function Door({ open, scale = 10 }: { open: boolean; scale?: number }) {
  return (
    <span className={open ? "bob" : undefined}>
      <Sprite name={open ? "doorOpen" : "doorClosed"} scale={scale} label={open ? "Puerta abierta" : "Puerta cerrada"} />
    </span>
  );
}
