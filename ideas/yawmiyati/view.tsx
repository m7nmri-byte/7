"use client";

import { useCallback, useMemo, useState } from "react";
import type { Entry } from "./types";
import { fetchEntries, fetchSettings } from "./db";
import { useLive } from "./hooks";
import { Column, FailureBar, Loading, Shell, TopBar } from "./ui";
import type { SectionKey } from "./nav";
import { Write } from "./screens/Write";
import { Calendar } from "./screens/Calendar";
import { Book } from "./screens/Book";
import { Trace } from "./screens/Trace";
import { SettingsScreen } from "./screens/SettingsScreen";
import { EntrySheet } from "./screens/EntrySheet";

export default function YawmiyatiView() {
  const [section, setSection] = useState<SectionKey>("write");
  const [open, setOpen] = useState<Entry | null>(null);
  const [tag, setTag] = useState<string | null>(null);
  const [dayFocus, setDayFocus] = useState<string | null>(null);

  const settings = useLive("yom_settings", fetchSettings);
  const entries = useLive("yom_entries", fetchEntries);

  const list = useMemo(() => entries.data ?? [], [entries.data]);

  /** المفتوح يُعاد التقاطه من الجلب الأخير، فلا تبقى النافذة على نسخةٍ قديمة */
  const live = useMemo(
    () => (open ? (list.find((e) => e.id === open.id) ?? null) : null),
    [open, list],
  );

  const refresh = useCallback(() => {
    void entries.refresh();
  }, [entries]);

  /** وسمٌ يُنقر في أيّ شاشة ينقل إلى الدفتر مصفّى عليه */
  const pickTag = useCallback((t: string | null) => {
    setTag(t);
    if (t) {
      setOpen(null);
      setSection("book");
    }
  }, []);

  const booting = settings.loading || entries.loading;
  const coreError = settings.error ?? entries.error;

  return (
    <Shell readFont={settings.data?.read_font ?? "amiri"}>
      <TopBar section={section} onGo={setSection} writerName={settings.data?.writer_name ?? ""} />
      <FailureBar />

      <Column>
        {coreError ? (
          <div className="mx-auto flex max-w-lg flex-col gap-3 rounded-2xl border border-y-danger/30 bg-y-danger/5 p-6">
            <p className="text-sm font-semibold text-y-danger">تعذّر فتح الدفتر</p>
            <p className="text-xs leading-relaxed text-y-dim">{coreError}</p>
            <p className="text-xs leading-relaxed text-y-faint">
              الدفتر لم يُفتح في قاعدة البيانات بعد. في محرّر SQL في Supabase: شغّل
              <span className="mark"> ideas/yawmiyati/sql/schema.sql </span>
              لإنشاء جدوليه، ثم
              <span className="mark"> ideas/yawmiyati/sql/grants.sql </span>
              ليُؤذن للمتصفّح بقراءتهما.
            </p>
          </div>
        ) : booting ? (
          <Loading />
        ) : (
          <>
            {section === "write" && (
              <Write
                entries={list}
                settings={settings.data ?? null}
                onSaved={refresh}
                onOpen={setOpen}
              />
            )}

            {section === "calendar" && (
              <Calendar entries={list} focus={dayFocus} onOpen={setOpen} />
            )}

            {section === "book" && (
              <Book entries={list} tag={tag} onTag={pickTag} onOpen={setOpen} />
            )}

            {section === "trace" && (
              <Trace
                entries={list}
                onOpenDay={(iso) => {
                  setDayFocus(iso);
                  setSection("calendar");
                }}
              />
            )}

            {section === "settings" && (
              <SettingsScreen
                key={settings.data ? "loaded" : "empty"}
                settings={settings.data ?? null}
                entries={list}
                onChanged={settings.refresh}
              />
            )}
          </>
        )}
      </Column>

      {live && (
        <EntrySheet
          key={live.id}
          entry={live}
          onClose={() => setOpen(null)}
          onChanged={refresh}
          onTag={pickTag}
        />
      )}
    </Shell>
  );
}
