import { LegalPage } from "@/components/legal/LegalPage";
import { getLegal } from "@/server/content/read";

export async function generateMetadata() {
  return { title: (await getLegal("aviso-de-privacidad")).shortTitle };
}

export default async function Page() {
  return <LegalPage doc={await getLegal("aviso-de-privacidad")} />;
}
