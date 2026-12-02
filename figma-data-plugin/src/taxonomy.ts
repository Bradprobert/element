export const TAXONOMY = [
  "button",
  "text_input",
  "checkbox",
  "radio",
  "toggle",
  "icon",
  "text_label",
  "image",
  "tab",
  "list_item",
  "card",
  "dropdown",
  "spinner",
] as const;

export type ElementClass = (typeof TAXONOMY)[number];

const CLASS_PATTERNS: Array<[RegExp, ElementClass]> = [
  [/spinner|loader|loading|activity\s*indicator|circular\s*progress/i, "spinner"],
  [/\bradio\b/i, "radio"],
  [/check\s*-?box|checkmark/i, "checkbox"],
  [/toggle|switch/i, "toggle"],
  [/drop\s*-?down|select(?!ed)|picker|combo/i, "dropdown"],
  [/text\s*-?field|text\s*-?input|search\s*bar|input|otp/i, "text_input"],
  [/\btab\b(?!\s*bar)|segmented|tab\s*item/i, "tab"],
  [/list\s*item|\bcell\b|settings\s*row/i, "list_item"],
  [/\bcard\b/i, "card"],
  [/button|\bbtn\b|\bcta\b|\bfab\b|chip/i, "button"],
  [/\bicon\b|sf\s*symbol|material\s*symbol|logo/i, "icon"],
  [/avatar|image|photo|thumbnail|illustration/i, "image"],
];

export function inferClassFromName(name: string): ElementClass | null {
  for (const [rx, cls] of CLASS_PATTERNS) {
    if (rx.test(name)) return cls;
  }
  return null;
}
