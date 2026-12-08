export type CategoryGroup = "IR" | "SIR" | "Full Art" | "Alt Art" | "GX" | "Övrigt";

export const GROUP_ORDER: CategoryGroup[] = ["IR", "SIR", "Full Art", "Alt Art", "GX", "Övrigt"];

// Grupperar arkets kategorier till flikarna på artsidan.
export function categoryGroup(category: string): CategoryGroup {
  const c = category.trim().toLowerCase();
  if (c === "sir" || c === "sir-promo") return "SIR";
  if (c === "ir" || c === "ir-promo" || c === "illustrerad promo") return "IR";
  if (c.includes("full art") || c === "rainbow") return "Full Art";
  if (c.includes("alternate art") || c.includes("alt art")) return "Alt Art";
  if (c === "gx") return "GX";
  return "Övrigt";
}
