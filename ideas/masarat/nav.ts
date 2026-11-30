export type SectionKey = "topics" | "tasks" | "settings";

export const SECTIONS: { key: SectionKey; title: string }[] = [
  { key: "topics", title: "المسارات" },
  { key: "tasks", title: "المهامّ" },
  { key: "settings", title: "الإعدادات" },
];
