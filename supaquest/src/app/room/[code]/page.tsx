import { Suspense } from "react";
import { RoomScreen } from "./room-screen";

export default function RoomPage() {
  return (
    <Suspense fallback={null}>
      <RoomScreen />
    </Suspense>
  );
}
