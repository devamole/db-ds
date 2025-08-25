import { notFound } from "next/navigation";
import DrawerBridge from "@/features/dashboard/components/DrawerBridge";

type Params = { dailyId: string };
type DrawerPageProps = {
  params: Promise<Params>;                  // <- Next 15: params como Promise
  searchParams?: Promise<Record<string, string | string[] | undefined>>; // opcional
};

export const runtime = "nodejs";

export default async function DrawerPage({ params }: DrawerPageProps) {
  const { dailyId } = await params;         // <- await al Promise de params
  const id = Number(dailyId);

  if (!Number.isFinite(id) || id <= 0) {
    notFound();
  }

  // Renderizamos el drawer con un bridge cliente para manejar onClose (router.back)
  return <DrawerBridge dailyId={id} />;
}

export async function generateMetadata({ params }: DrawerPageProps) {
  const { dailyId } = await params;
  return {
    title: `Ciclo #${dailyId} · Drawer`,
  };
}
