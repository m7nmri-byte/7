export type SectionKey = "circle" | "records" | "settings";

/**
 * ثلاثٌ لا خمس.
 *
 * التحضيرُ والتسجيلُ شيءٌ واحد فصارا شاشةً واحدة، والحلقاتُ
 * ومعلّموها تُفتح مرّةً في السنة فطُويت في الإعدادات.
 */
export const SECTIONS: { key: SectionKey; title: string }[] = [
  { key: "circle", title: "الحلقة" },
  { key: "records", title: "السجلّ" },
  { key: "settings", title: "الإعدادات" },
];
