// Who runs the site, shown in the footer, privacy policy, ticket terms and email footers.
// Fill these in once Liam confirms them. Blank fields are simply left off.
export const BUSINESS = {
  name: "The Lucky Mat",
  // Liam's sole trader ABN, e.g. "12 345 678 901".
  abn: "",
  // An inbox someone reads, e.g. "hello@theluckymat.com".
  email: "",
  // Instagram handle without the @.
  instagram: "",
} as const;

// One line: "The Lucky Mat · ABN 12 345 678 901 · hello@theluckymat.com · Melbourne"
export const businessLine = () =>
  [BUSINESS.name, BUSINESS.abn && `ABN ${BUSINESS.abn}`, BUSINESS.email, "Melbourne VIC"]
    .filter(Boolean)
    .join(" · ");

// How to reach us, in words, for policies and terms.
export const contactWords = () => {
  const ways = [
    BUSINESS.email && `email ${BUSINESS.email}`,
    BUSINESS.instagram && `DM @${BUSINESS.instagram} on Instagram`,
    "reply to any email from us",
  ].filter(Boolean) as string[];
  return ways.length > 1 ? `${ways.slice(0, -1).join(", ")} or ${ways.at(-1)}` : ways[0];
};
