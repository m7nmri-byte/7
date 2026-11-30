export type SectionKey =
  | "home"
  | "sell"
  | "sales"
  | "inventory"
  | "purchases"
  | "customers"
  | "expenses"
  | "reports"
  | "settings";

export type NavItem = {
  key: SectionKey;
  label: string;
  title: string;
  subtitle: string;
  icon: string;
};

export type NavGroup = { label: string; items: NavItem[] };

export const NAV: NavGroup[] = [
  {
    label: "",
    items: [
      {
        key: "home",
        label: "الرئيسة",
        title: "الرئيسة",
        subtitle: "ما جرى اليوم، وما يحتاج انتباهك",
        icon: "M4 11.5 12 4l8 7.5M6 10v10h12V10",
      },
      {
        key: "sell",
        label: "بيع",
        title: "بيعة جديدة",
        subtitle: "اختر الأصناف، ويُخصم المخزون ويُجمَّد ثمنه",
        icon: "M5.5 7.5h13l-1 10.5h-11zM9 7.5V6a3 3 0 0 1 6 0v1.5",
      },
    ],
  },
  {
    label: "الحركة",
    items: [
      {
        key: "sales",
        label: "المبيعات",
        title: "المبيعات",
        subtitle: "كل فاتورة بربحها",
        icon: "M7 4h7l4 4v12H7zM14 4v4h4M10 13h5M10 16.5h3",
      },
      {
        key: "purchases",
        label: "المشتريات",
        title: "المشتريات",
        subtitle: "ما يدخل المخزون، ومعه الشحن",
        icon: "M4 7.5h3l2 9h9l2-6H7M10 20.5a1 1 0 1 0 0-2 1 1 0 0 0 0 2ZM17 20.5a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z",
      },
      {
        key: "expenses",
        label: "المصروفات",
        title: "المصروفات",
        subtitle: "ما يُنفق خارج ثمن البضاعة",
        icon: "M12 4v16M8.5 7.5h5.2a2.2 2.2 0 0 1 0 4.4H9.5a2.2 2.2 0 0 0 0 4.4h5.4",
      },
    ],
  },
  {
    label: "السجلّ",
    items: [
      {
        key: "inventory",
        label: "المخزون",
        title: "المخزون",
        subtitle: "الأصناف وأرصدتها وتكلفتها",
        icon: "M4 8.5 12 4.5l8 4v7L12 19.5l-8-4zM4 8.5l8 4 8-4M12 12.5v7",
      },
      {
        key: "customers",
        label: "العملاء",
        title: "العملاء",
        subtitle: "من لك عنده، ومن سدّد",
        icon: "M12 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM5 20v-1.5A4.5 4.5 0 0 1 9.5 14h5a4.5 4.5 0 0 1 4.5 4.5V20",
      },
      {
        key: "reports",
        label: "التقارير",
        title: "التقارير",
        subtitle: "الربح، والأكثر مبيعًا، وأعمار الديون",
        icon: "M4 19h16M6.5 19V11M12 19V5M17.5 19v-6",
      },
    ],
  },
  {
    label: "الإعدادات",
    items: [
      {
        key: "settings",
        label: "الإعدادات",
        title: "الإعدادات",
        subtitle: "اسم النشاط والعملة والضريبة والحدود",
        icon: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM19.4 13.5a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V20a2 2 0 1 1-4 0v-.1A1.6 1.6 0 0 0 9 18.4a1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1A1.6 1.6 0 0 0 4.6 9a1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1Z",
      },
    ],
  },
];

const FLAT = NAV.flatMap((g) => g.items);

export const navItem = (key: SectionKey): NavItem =>
  FLAT.find((i) => i.key === key) ?? FLAT[0];
