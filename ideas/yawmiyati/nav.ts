export type SectionKey = "write" | "calendar" | "book" | "trace" | "settings";

export const SECTIONS: { key: SectionKey; title: string }[] = [
  { key: "write", title: "اكتب" },
  { key: "calendar", title: "التقويم" },
  { key: "book", title: "الدفتر" },
  { key: "trace", title: "الأثر" },
  { key: "settings", title: "الإعدادات" },
];
