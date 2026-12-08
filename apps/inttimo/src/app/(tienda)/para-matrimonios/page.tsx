import { ContentPage, contentMetadata } from "@/components/content/ContentPage";

export const generateMetadata = () => contentMetadata("para-matrimonios");

export default function Page() {
  return <ContentPage id="para-matrimonios" />;
}
