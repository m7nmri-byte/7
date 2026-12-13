import dynamic from "next/dynamic";
import type { ComponentType } from "react";

/** هوية الأداة حين تُثبَّت كتطبيق مستقل */
export type AppIcon = {
  /** لون الخلفية */
  bg: string;
  /** لون الرسم */
  fg: string;
  /** مسار SVG داخل مربّع 24×24 */
  path: string;
  /** سماكة الخط، أو "fill" للمسارات المملوءة */
  stroke?: number | "fill";
};

/** موقع مجمّع: عدة أدوات تحت مظلّة واحدة في القائمة الجانبية */
export type Group = {
  slug: string;
  title: string;
  summary: string;
  icon: AppIcon;
};

export type Idea = {
  /** لا تظهر في القائمة ولا الفهرس — صفحة موقع مجمّع أو ما شابه */
  hidden?: boolean;
  /** خلفية شاشة الإقلاع — لون سطح الأداة لا بلاطة أيقونتها */
  appBg?: string;
  /**
   * اتجاه الشاشة في التطبيق المثبَّت.
   * الافتراضي "portrait" لأنّ معظم الأدوات بحجم الجوال؛ وما بُني
   * للشاشة العريضة — كنظام الجمعية بقائمته الجانبية وأعمدته —
   * يُقفل على الطول ظلمًا، فيُعلن اتجاهه.
   */
  orientation?: "portrait" | "any";
  /** إن كانت الأداة جزءًا من موقع مجمّع */
  group?: string;
  /** المعرّف في الرابط: ‎/lab/<slug> */
  slug: string;
  title: string;
  /** سطر واحد يظهر في الفهرس */
  summary: string;
  tags: string[];
  /** متى بدأت — بصيغة YYYY-MM */
  started: string;
  /** أيقونة التطبيق المستقل */
  icon: AppIcon;
  /** يُملأ حين تنتقل الفكرة إلى مشروع مستقل */
  movedUrl?: string;
};

/* ────────────────────────────────────────────────────────────
   لإضافة أداة:
     ١. أنشئ  ideas/<slug>/view.tsx  يُصدّر مكوّناً افتراضياً
     ٢. أضف سطراً في ideas أدناه، ومعه أيقونته
     ٣. أضف سطراً في views أدناه
   لنزعها: احذف الثلاثة.
   ──────────────────────────────────────────────────────────── */

export const groups: Group[] = [
  {
    slug: "matam",
    title: "مطعم",
    summary: "نظام متكامل: العميل والمطبخ والإدارة والمندوب.",
    icon: {
      bg: "#d1492a",
      fg: "#ffffff",
      // شوكة وسكين
      path: "M8 3v7a2 2 0 0 0 4 0V3M10 10v11M16 3c-1.4 2-2 4-2 7h4c0-3-.6-5-2-7zM16 10v11",
      stroke: 1.8,
    },
  },
];

export const ideas: Idea[] = [
  {
    slug: "halaqa",
    appBg: "#f7f3ea",
    orientation: "any",
    title: "حلقتي",
    summary: "الحلقة القرآنية: تحضيرٌ يوميّ، وأين وصل كلّ طالب.",
    tags: ["قرآن", "تعليم"],
    started: "2026-12",
    icon: {
      bg: "#6b4a2a",
      fg: "#ffffff",
      // مصحفٌ مفتوح على حامله
      path: "M12 7.4C10.3 6 8 5.4 4.5 5.4v11C8 16.4 10.3 17 12 18.4M12 7.4c1.7-1.4 4-2 7.5-2v11c-3.5 0-5.8.6-7.5 2M12 7.4v11",
      stroke: 1.7,
    },
  },
  {
    slug: "masarat",
    appBg: "#f3f2f5",
    orientation: "any",
    title: "مسارات",
    summary: "موضوعاتٌ تكتب فيها على مهل، وتحت كلٍّ مهامُّه.",
    tags: ["كتابة", "مهام"],
    started: "2026-11",
    icon: {
      bg: "#7a2f45",
      fg: "#ffffff",
      // ثلاثة مساراتٍ تمضي، وعلامةٌ على كلٍّ منها
      path: "M4 6.5h16M4 12h16M4 17.5h16M8.5 6.5v0M13 12v0M6.5 17.5v0",
      stroke: 1.8,
    },
  },
  {
    slug: "mawarid",
    appBg: "#f8f6f1",
    orientation: "any",
    title: "موارد",
    summary: "كل مصدر دخلٍ ممكن، والمهارات تحته، والخطوات إليه.",
    tags: ["دخل", "تخطيط"],
    started: "2026-11",
    icon: {
      bg: "#0f6b63",
      fg: "#ffffff",
      // جذعٌ يتفرّع — موردٌ واحد ينشعب إلى عدّة
      path: "M12 21v-6.5M12 14.5 6.5 9.6M12 14.5l5.5-4.9M6.5 9.6V6.4M17.5 9.6V6.4M12 14.5V4.2",
      stroke: 1.8,
    },
  },
  {
    slug: "yawmiyati",
    appBg: "#0e0f13",
    orientation: "any",
    title: "يومياتي",
    summary: "اكتب كما يأتيك، ويُحفظ في يومه، وتجده في تقويمه.",
    tags: ["كتابة", "يوميات"],
    started: "2026-11",
    icon: {
      bg: "#16181e",
      fg: "#d9a441",
      // دفترٌ بعلامةٍ بين صفحاته
      path: "M6.2 3.6h11a1 1 0 0 1 1 1v15.2a1 1 0 0 1-1 1h-11a2 2 0 0 1-2-2V5.6a2 2 0 0 1 2-2ZM4.2 17.4h13M9.6 3.6v6.2l2.1-1.4 2.1 1.4V3.6",
      stroke: 1.7,
    },
  },
  {
    slug: "tijarati",
    appBg: "#f4f6f8",
    orientation: "any",
    title: "تجارتي",
    summary: "المخزون والتكلفة والمبيعات والعملاء والمصروفات.",
    tags: ["تجارة", "مخزون"],
    started: "2026-11",
    icon: {
      bg: "#2d4a7c",
      fg: "#ffffff",
      // صندوق مفتوح — المخزون أصل النظام
      path: "M3.5 8.2 12 4l8.5 4.2v7.6L12 20l-8.5-4.2zM3.5 8.2 12 12.4l8.5-4.2M12 12.4V20",
      stroke: 1.7,
    },
  },
  {
    slug: "jam",
    appBg: "#f6f6f3",
    orientation: "any",
    title: "جمعية",
    summary: "نظام إداري داخلي: الفريق والمهام والاعتماد والبرامج والمالية.",
    tags: ["إدارة", "جمعية"],
    started: "2026-11",
    icon: {
      bg: "#3f6b4a",
      fg: "#ffffff",
      // يدان تحملان قلباً
      path: "M12 20.2s-6.6-4.3-6.6-9.2a3.9 3.9 0 0 1 6.6-2.5 3.9 3.9 0 0 1 6.6 2.5c0 4.9-6.6 9.2-6.6 9.2Z",
      stroke: 1.7,
    },
  },
  {
    slug: "nashat",
    appBg: "#0f1419",
    title: "نشاط",
    summary: "سجلّ العمل اليومي: جلسات ومقاطعات وإحصاءات تركيز.",
    tags: ["إنتاجية", "وقت"],
    started: "2026-09",
    icon: {
      bg: "#0f1419",
      fg: "#4ea8de",
      // ساعة: دائرة وعقربان
      path: "M12 3.2a8.8 8.8 0 1 0 0 17.6 8.8 8.8 0 0 0 0-17.6ZM12 7.4V12l3.4 2.2",
      stroke: 1.8,
    },
  },
  {
    slug: "matam",
    hidden: true,
    appBg: "#15110f",
    title: "مطعم",
    summary: "نظام المطعم: العميل والمطبخ والإدارة والمندوب في شاشة واحدة.",
    tags: ["مطعم"],
    started: "2026-11",
    icon: {
      bg: "#d1492a",
      fg: "#ffffff",
      path: "M8 3v7a2 2 0 0 0 4 0V3M10 10v11M16 3c-1.4 2-2 4-2 7h4c0-3-.6-5-2-7zM16 10v11",
      stroke: 1.8,
    },
  },
  {
    slug: "matam-customer",
    appBg: "#f7f5f2",
    group: "matam",
    title: "العميل",
    summary: "تصفّح القائمة، اطلب، وتابع طلبك لحظة بلحظة.",
    tags: ["مطعم", "عميل"],
    started: "2026-11",
    icon: {
      bg: "#d1492a",
      fg: "#ffffff",
      // كيس طلبات
      path: "M5.5 8h13l-1 12.5h-11zM9 8V6a3 3 0 0 1 6 0v2",
      stroke: 1.7,
    },
  },
  {
    slug: "matam-kitchen",
    appBg: "#f7f5f2",
    group: "matam",
    title: "المطبخ",
    summary: "الطلبات الواردة ومسارها حتى الجاهزية.",
    tags: ["مطعم", "مطبخ"],
    started: "2026-11",
    icon: {
      bg: "#2e7d57",
      fg: "#ffffff",
      // قبّعة طاهٍ
      path: "M6 20h12v-6a4 4 0 1 0-2.6-7 4 4 0 0 0-6.8 0A4 4 0 1 0 6 14zM6 16.5h12",
      stroke: 1.7,
    },
  },
  {
    slug: "matam-admin",
    appBg: "#f7f5f2",
    group: "matam",
    title: "الإدارة",
    summary: "القائمة والطلبات والمندوبون والتقارير والإعدادات.",
    tags: ["مطعم", "إدارة"],
    started: "2026-11",
    icon: {
      bg: "#2f6fa8",
      fg: "#ffffff",
      // أعمدة بيانية
      path: "M5 20V11M12 20V5M19 20v-6",
      stroke: 2.2,
    },
  },
  {
    slug: "matam-driver",
    appBg: "#f7f5f2",
    group: "matam",
    title: "المندوب",
    summary: "الطلبات الجاهزة، استلامها، وتسليمها.",
    tags: ["مطعم", "توصيل"],
    started: "2026-11",
    icon: {
      bg: "#b8791a",
      fg: "#ffffff",
      // دبّوس موقع
      path: "M12 21s6.5-5.6 6.5-11a6.5 6.5 0 1 0-13 0C5.5 15.4 12 21 12 21Z M12 10.2v.1",
      stroke: 1.7,
    },
  },
];

export const views: Record<string, ComponentType> = {
  halaqa: dynamic(() => import("./halaqa/view")),
  masarat: dynamic(() => import("./masarat/view")),
  mawarid: dynamic(() => import("./mawarid/view")),
  yawmiyati: dynamic(() => import("./yawmiyati/view")),
  tijarati: dynamic(() => import("./tijarati/view")),
  jam: dynamic(() => import("./jam/view")),
  nashat: dynamic(() => import("./nashat/view")),
  matam: dynamic(() => import("./matam-bench/view")),
  "matam-customer": dynamic(() => import("./matam-customer/view")),
  "matam-kitchen": dynamic(() => import("./matam-kitchen/view")),
  "matam-admin": dynamic(() => import("./matam-admin/view")),
  "matam-driver": dynamic(() => import("./matam-driver/view")),
};

export function getIdea(slug: string): Idea | undefined {
  return ideas.find((i) => i.slug === slug);
}

/** رسم أيقونة الأداة كنصّ SVG — يُستعمل للتطبيق المستقل وللصفحة */
export function iconSvg(icon: AppIcon, size = 512): string {
  const r = Math.round(size * 0.22);
  const inset = size * 0.22;
  const scale = (size - inset * 2) / 24;
  const draw =
    icon.stroke === "fill"
      ? `<path d="${icon.path}" fill="${icon.fg}"/>`
      : `<path d="${icon.path}" fill="none" stroke="${icon.fg}" stroke-width="${icon.stroke ?? 1.8}" stroke-linecap="round" stroke-linejoin="round"/>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <rect width="${size}" height="${size}" rx="${r}" fill="${icon.bg}"/>
  <g transform="translate(${inset} ${inset}) scale(${scale})">${draw}</g>
</svg>`;
}

export const getGroup = (slug: string): Group | undefined =>
  groups.find((g) => g.slug === slug);

/** أدوات موقع مجمّع */
export const groupIdeas = (slug: string): Idea[] =>
  ideas.filter((i) => i.group === slug);

/** الأدوات المستقلة — ما لا ينتمي إلى مجموعة */
export const soloIdeas = (): Idea[] =>
  ideas.filter((i) => !i.group && !i.hidden);
