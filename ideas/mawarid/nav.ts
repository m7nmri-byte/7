export type SectionKey = "map" | "sources" | "skills" | "income" | "steps" | "settings";

export const SECTIONS: { key: SectionKey; title: string }[] = [
  { key: "map", title: "الخريطة" },
  { key: "sources", title: "الموارد" },
  { key: "skills", title: "المهارات" },
  { key: "income", title: "الدخل" },
  { key: "steps", title: "الخطوات" },
  { key: "settings", title: "الإعدادات" },
];
