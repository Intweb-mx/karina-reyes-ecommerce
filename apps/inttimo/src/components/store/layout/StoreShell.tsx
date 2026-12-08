import type { ReactNode } from "react";
import { getSite } from "@/server/content/read";
import { StoreFrame } from "./StoreFrame";

/** Marco global de la tienda con el menú y el pie publicados desde el panel. */
export async function StoreShell({ children }: { children: ReactNode }) {
  return <StoreFrame site={await getSite()}>{children}</StoreFrame>;
}
