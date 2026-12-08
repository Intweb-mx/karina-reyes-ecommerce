import { ContentPage, contentMetadata } from "@/components/content/ContentPage";

export const generateMetadata = () => contentMetadata("contacto");

export default function Page() {
  return <ContentPage id="contacto" />;
}
