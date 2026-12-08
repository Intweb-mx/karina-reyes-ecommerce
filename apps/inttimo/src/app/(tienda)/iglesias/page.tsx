import { ContentPage, contentMetadata } from "@/components/content/ContentPage";

export const generateMetadata = () => contentMetadata("iglesias");

export default function Page() {
  return <ContentPage id="iglesias" />;
}
