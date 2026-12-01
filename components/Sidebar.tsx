"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { useSession } from "@/components/SessionProvider";
import { ServiceLinks } from "@/components/ServiceLinks";
import { getIdea, groupIdeas, groups, soloIdeas } from "@/ideas";
import { useVisibility } from "@/lib/visibility";
import { setPin, usePin } from "@/lib/rail";
import { DEVICES, toggleDevice, useDevices } from "@/ideas/matam-bench/devices";

const rowBase =
  "flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm transition-colors";

function NavLink({
  href,
  active,
  onNavigate,
  children,
}: {
  href: string;
  active: boolean;
  onNavigate: () => void;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={`${rowBase} ${
        active
          ? "bg-brand-soft font-medium text-brand"
          : "text-muted hover:bg-card hover:text-ink"
      }`}
    >
      {children}
    </Link>
  );
}

/** أيقونة خطّية ترث لون الصفّ، بلا خلفية */
function Mark({ path }: { path: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="size-4 shrink-0">
      <path
        d={path}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * مفاتيح أجهزة المطعم: تُشغّل الواجهة وتُطفئها داخل المنصّة نفسها.
 * الضغط لا ينقلك إلى صفحة أخرى — يضيف الجهاز بجوار ما يعمل.
 */
function DeviceToggles({
  onNavigate,
  lbl,
}: {
  onNavigate: () => void;
  /** صنفُ الاسم — يُخفى في الشريط المطويّ */
  lbl: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const active = useDevices();
  const onBench = pathname === "/lab/matam";

  return (
    <>
      {DEVICES.map((d) => {
        const on = active.includes(d.key);
        return (
          <button
            key={d.key}
            aria-pressed={on}
            onClick={() => {
              toggleDevice(d.key);
              if (!onBench) router.push("/lab/matam");
              onNavigate();
            }}
            className={`${rowBase} justify-between ${
              on
                ? "bg-brand-soft font-medium text-brand"
                : "text-muted hover:bg-card hover:text-ink"
            }`}
          >
            <span className={lbl}>{d.label}</span>
            <span
              aria-hidden
              className="size-2 shrink-0 rounded-full transition-opacity"
              style={{ backgroundColor: d.tint, opacity: on ? 1 : 0.3 }}
            />
          </button>
        );
      })}
    </>
  );
}

export function SidebarContent({
  onNavigate,
  railed = false,
}: {
  onNavigate: () => void;
  /** مطويّةٌ الآن — تُعرض أيقوناتٍ حتى يُقترب منها */
  railed?: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { session, checking } = useSession();
  const { hidden, ready } = useVisibility();
  const pin = usePin();

  /**
   * أسماء الأدوات في الشريط المطويّ.
   *
   * الصفّ أيقونةٌ ثمّ اسم، والشريط يُظهر أوّله — فكان يطلّ من
   * حافته أوّلُ حرفٍ من كل اسم: شظايا لا تُقرأ ولا تدلّ. فتُخفى
   * الأسماء ما دام مطويًّا، وتعود حين يُقترب منه.
   */
  const lbl = railed
    ? "truncate opacity-0 transition-opacity duration-150 group-hover/rail:opacity-100"
    : "truncate";

  // المجموعة التي تخصّ الصفحة الحالية تُفتح وحدها
  const slug = pathname.startsWith("/lab/") ? pathname.slice(5) : "";
  const currentGroup = getIdea(slug)?.group ?? null;
  const [open, setOpen] = useState<string | null>(currentGroup);
  const shown = open ?? currentGroup;

  const group = shown ? groups.find((g) => g.slug === shown) : null;

  return (
    <div className="flex h-full w-64 flex-col gap-7 overflow-y-auto px-4 py-6">
      <div className="flex items-center justify-between gap-2">
        <Link
          href="/"
          onClick={onNavigate}
          className={`wordmark truncate px-3 text-sm tracking-[0.4em] text-ink transition-opacity hover:text-brand ${
            railed ? "opacity-0 group-hover/rail:opacity-100" : ""
          }`}
        >
          M7NMRI
        </Link>

        {/* التثبيت يغلب الحال التلقائيّ — لمن أراد القائمة مبسوطةً دائمًا */}
        <button
          onClick={() => setPin(pin === "open" ? "auto" : "open")}
          title={pin === "open" ? "دعها تنطوي من تلقائها" : "ثبّتها مبسوطة"}
          aria-label={pin === "open" ? "دعها تنطوي" : "ثبّتها مبسوطة"}
          className={`hidden shrink-0 rounded-lg p-1.5 transition-colors hover:bg-card lg:block ${
            pin === "open" ? "text-brand" : "text-faint hover:text-ink"
          } ${railed ? "opacity-0 group-hover/rail:opacity-100" : ""}`}
        >
          <svg viewBox="0 0 16 16" aria-hidden className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M6 2.5v11M2.5 3.5h11v9h-11z" strokeLinejoin="round" />
          </svg>
        </button>
      </div>

      <nav className="flex flex-1 flex-col gap-1">
        {group ? (
          <>
            <button
              onClick={() => setOpen(null)}
              className={`${rowBase} text-muted hover:bg-card hover:text-ink`}
            >
              <span aria-hidden className="text-base leading-none">
                ›
              </span>
              <span className={lbl}>رجوع</span>
            </button>

            {/* عنوان قسم لا صفّ تنقّل: بلا أيقونة، ويفصله خطّ عمّا تحته */}
            <h2
              className={`mt-3 border-b border-edge px-3 pb-2 text-[11px] font-medium tracking-[0.15em] text-faint ${
                railed ? "opacity-0 transition-opacity group-hover/rail:opacity-100" : ""
              }`}
            >
              {group.title}
            </h2>

            <DeviceToggles onNavigate={onNavigate} lbl={lbl} />
          </>
        ) : (
          <>
            <NavLink href="/" active={pathname === "/"} onNavigate={onNavigate}>
              <svg viewBox="0 0 16 16" aria-hidden className="size-4 shrink-0">
                <path
                  d="M2.5 7 8 2.5 13.5 7v6a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1V7Z"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.3"
                  strokeLinejoin="round"
                />
              </svg>
              <span className={lbl}>الرئيسية</span>
            </NavLink>

            {!ready ? (
              /* هيكلٌ بقدر الأدوات تقريبًا — فلا يقفز ما تحته حين تَرِد */
              <span aria-hidden className="flex flex-col gap-1">
                {[0, 1, 2, 3].map((k) => (
                  <span key={k} className="mx-1 h-9 animate-pulse rounded-xl bg-card" />
                ))}
              </span>
            ) : (
              <>
            {soloIdeas()
              .filter((i) => !hidden.has(i.slug))
              .map((i) => (
              <NavLink
                key={i.slug}
                href={`/lab/${i.slug}`}
                active={pathname === `/lab/${i.slug}`}
                onNavigate={onNavigate}
              >
                <Mark path={i.icon.path} />
                <span className={lbl}>{i.title}</span>
              </NavLink>
            ))}

            {groups
              .filter(
                (g) =>
                  !hidden.has(g.slug) &&
                  groupIdeas(g.slug).some((i) => !hidden.has(i.slug)),
              )
              .map((g) => (
              <button
                key={g.slug}
                onClick={() => {
                  setOpen(g.slug);
                  router.push(`/lab/${g.slug}`);
                  onNavigate();
                }}
                className={`${rowBase} justify-between text-muted hover:bg-card hover:text-ink`}
              >
                <span className="flex items-center gap-2.5">
                  <Mark path={g.icon.path} />
                  <span className={lbl}>{g.title}</span>
                </span>
                <span aria-hidden className="text-faint">
                  ‹
                </span>
              </button>
            ))}
              </>
            )}
          </>
        )}
      </nav>

      {/**
       * التذييل في الشريط المطويّ.
       *
       * صفُّ أيقونات الخدمات يتباعد على عرض القائمة المبسوطة، فإذا
       * ضاقت لم يظهر منه إلّا أوّلُه — أيقونةٌ من خمسٍ بلا دلالة.
       * فيُخفى حتى يُقترب من القائمة، ويبقى في الشريط ما يُفهم
       * وحده: حرفُ الحساب.
       */}
      <div
        className={`flex flex-col gap-2 border-t border-edge pt-4 transition-opacity ${
          railed ? "opacity-0 group-hover/rail:opacity-100" : ""
        }`}
      >
        {checking ? (
          <span aria-hidden className="mx-1 h-9 animate-pulse rounded-xl bg-card" />
        ) : session ? (
          <div className="flex items-center gap-2.5 rounded-xl px-2 py-1.5">
            <span
              aria-hidden
              className="grid size-7 shrink-0 place-items-center rounded-full bg-brand-soft text-xs font-medium text-brand"
            >
              {(session.user.email ?? "?").charAt(0).toUpperCase()}
            </span>
            <span
              className="mark min-w-0 flex-1 truncate text-xs text-muted"
              title={session.user.email}
            >
              {session.user.email}
            </span>
            <button
              onClick={() => {
                onNavigate();
                void supabase.auth.signOut();
              }}
              title="تسجيل الخروج"
              aria-label="تسجيل الخروج"
              className="shrink-0 rounded-lg p-1.5 text-faint transition-colors hover:bg-card hover:text-ink"
            >
              <svg viewBox="0 0 16 16" aria-hidden className="size-4">
                <path
                  d="M6.5 14h-3a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1h3M10.5 11 13.5 8l-3-3M13.5 8h-7"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </div>
        ) : (
          <NavLink href="/login" active={pathname === "/login"} onNavigate={onNavigate}>
            <svg viewBox="0 0 16 16" aria-hidden className="size-4 shrink-0">
              <path
                d="M6.5 14h-3a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1h3M10.5 11 13.5 8l-3-3M13.5 8h-7"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            تسجيل الدخول
          </NavLink>
        )}

        <ServiceLinks />
      </div>
    </div>
  );
}
