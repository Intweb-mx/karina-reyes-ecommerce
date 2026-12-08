import { ContentPage, contentMetadata } from "@/components/content/ContentPage";

export const generateMetadata = () => contentMetadata("ayuda");

export default function Page() {
  return <ContentPage id="ayuda" />;
}
