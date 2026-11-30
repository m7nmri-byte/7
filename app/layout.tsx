import type { Metadata, Viewport } from "next";
import {
  Amiri,
  IBM_Plex_Sans_Arabic,
  Inter,
  Noto_Naskh_Arabic,
  Readex_Pro,
  Tajawal,
} from "next/font/google";
import { AppShell } from "@/components/AppShell";
import { RegisterSW } from "@/components/RegisterSW";
import { SessionProvider } from "@/components/SessionProvider";
import "./globals.css";

/** للاسم وللأرقام: خطوط النظام لا تنزل إلى وزن ١٠٠، وأرقام المونو قاسية */
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["100", "200", "300", "400", "500"],
  display: "swap",
});

/**
 * خطوط القراءة العربية — يختار صاحب الدفتر واحدًا منها.
 *
 * كلّها ‎preload: false‎ عمدًا: لا يُنزَّل منها شيء إلّا الذي
 * يُستعمل فعلًا، فلا تحمل بقيّة صفحات الموقع ثقلَ خمسة خطوط
 * لا تظهر فيها.
 */
const amiri = Amiri({
  variable: "--font-amiri",
  subsets: ["arabic"],
  weight: ["400", "700"],
  display: "swap",
  preload: false,
});

const naskh = Noto_Naskh_Arabic({
  variable: "--font-naskh",
  subsets: ["arabic"],
  display: "swap",
  preload: false,
});

const plex = IBM_Plex_Sans_Arabic({
  variable: "--font-plex",
  subsets: ["arabic"],
  weight: ["400", "600"],
  display: "swap",
  preload: false,
});

const tajawal = Tajawal({
  variable: "--font-tajawal",
  subsets: ["arabic"],
  weight: ["400", "700"],
  display: "swap",
  preload: false,
});

const readex = Readex_Pro({
  variable: "--font-readex",
  subsets: ["arabic"],
  display: "swap",
  preload: false,
});

const fonts = [inter, amiri, naskh, plex, tajawal, readex].map((f) => f.variable).join(" ");

export const viewport: Viewport = {
  themeColor: "#1a1a1a",
};

export const metadata: Metadata = {
  metadataBase: new URL("https://m7nmri.vercel.app"),
  title: { template: "%s | m7nmri", default: "m7nmri" },
  openGraph: { title: "m7nmri", locale: "ar", type: "website" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ar" dir="rtl" className={fonts}>
      <body className="bg-paper font-sans text-ink">
        <RegisterSW />
        <SessionProvider>
          <AppShell>{children}</AppShell>
        </SessionProvider>
      </body>
    </html>
  );
}
