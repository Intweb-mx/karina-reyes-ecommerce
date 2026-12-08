import { ContentPage, contentMetadata } from "@/components/content/ContentPage";

export async function generateMetadata({ params }: PageProps<"/p/[id]">) {
  return contentMetadata((await params).id);
}

/** Páginas creadas desde el panel. */
export default async function Page({ params }: PageProps<"/p/[id]">) {
  return <ContentPage id={(await params).id} />;
}
