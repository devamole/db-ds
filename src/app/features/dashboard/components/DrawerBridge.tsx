"use client";

import { useRouter } from "next/navigation";
import CycleDrawer from "./CycleDrawer";

export default function DrawerBridge({ dailyId }: { dailyId: number }) {
  const router = useRouter();
  return (
    <CycleDrawer
      dailyId={dailyId}
      open={true}
      onClose={() => {
        // Al cerrar, volvemos a la ruta base (cierra el slot @drawer)
        router.back();
      }}
    />
  );
}
