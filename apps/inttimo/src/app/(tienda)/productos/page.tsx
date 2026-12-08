import { ContentPage, contentMetadata } from "@/components/content/ContentPage";

export const generateMetadata = () => contentMetadata("productos");

export default function Page() {
  return <ContentPage id="productos" />;
}
