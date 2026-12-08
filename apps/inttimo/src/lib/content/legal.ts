import type { LegalDocument } from "../../content/legal/types.ts";
import type { LegalDoc } from "./documents.ts";

export const toLegalDocument = (slug: string, doc: LegalDoc): LegalDocument => ({
  slug,
  shortTitle: doc.shortTitle,
  title: doc.title,
  updated: doc.updated,
  facts: doc.facts.length ? doc.facts : undefined,
  intro: doc.intro,
  sections: doc.sections,
  appendix: doc.appendix[0],
});
