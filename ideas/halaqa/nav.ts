export type SectionKey = "today" | "students" | "records" | "circles" | "settings";

export const SECTIONS: { key: SectionKey; title: string }[] = [
  { key: "today", title: "التحضير" },
  { key: "students", title: "الطلّاب" },
  { key: "records", title: "السجلّ" },
  { key: "circles", title: "الحلقات" },
  { key: "settings", title: "الإعدادات" },
];
