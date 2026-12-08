import { ContentPage, contentMetadata } from "@/components/content/ContentPage";

export const generateMetadata = () => contentMetadata("filosofia");

export default function Page() {
  return <ContentPage id="filosofia" />;
}
