"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { Source } from "./types";
import {
  fetchIncome,
  fetchLinks,
  fetchSettings,
  fetchSkills,
  fetchSources,
  fetchSteps,
} from "./db";
import { useLive } from "./hooks";
import { setCurrency, money, num } from "./money";
import { Body, FailureBar, Loading, Shell, TopBar } from "./ui";
import type { SectionKey } from "./nav";
import { Map } from "./screens/Map";
import { Sources } from "./screens/Sources";
import { SourceSheet } from "./screens/SourceSheet";
import { SourceForm } from "./screens/SourceForm";
import { Skills } from "./screens/Skills";
import { Income } from "./screens/Income";
import { Steps } from "./screens/Steps";
import { SettingsScreen } from "./screens/SettingsScreen";

export default function MawaridView() {
  const [section, setSection] = useState<SectionKey>("map");
  const [open, setOpen] = useState<Source | null>(null);
  const [draft, setDraft] = useState<Partial<Source> | null>(null);

  const settings = useLive("mor_settings", fetchSettings);
  const sources = useLive("mor_sources", fetchSources);
  const skills = useLive("mor_skills", fetchSkills);
  const links = useLive("mor_source_skills", fetchLinks);
  const income = useLive("mor_income", fetchIncome);
  const steps = useLive("mor_steps", fetchSteps);

  /** العملة من الإعدادات — تُضبط في تأثير لا في تصيير */
  const currency = settings.data?.currency;
  useEffect(() => {
    setCurrency(currency);
  }, [currency]);

  const sourceList = useMemo(() => sources.data ?? [], [sources.data]);
  const skillList = useMemo(() => skills.data ?? [], [skills.data]);
  const linkList = useMemo(() => links.data ?? [], [links.data]);
  const incomeList = useMemo(() => income.data ?? [], [income.data]);
  const stepList = useMemo(() => steps.data ?? [], [steps.data]);

  /** المفتوح يُعاد التقاطه من الجلب الأخير، فلا تبقى النافذة على نسخةٍ قديمة */
  const live = useMemo(
    () => (open ? (sourceList.find((s) => s.id === open.id) ?? null) : null),
    [open, sourceList],
  );

  const refresh = useCallback(() => {
    void sources.refresh();
    void skills.refresh();
    void links.refresh();
    void income.refresh();
    void steps.refresh();
  }, [sources, skills, links, income, steps]);

  const allTime = incomeList.reduce((s, i) => s + Number(i.amount), 0);
  const live_count = sourceList.filter((s) => s.status !== "dropped").length;

  const booting = settings.loading || sources.loading || income.loading;
  const coreError = settings.error ?? sources.error ?? income.error;

  return (
    <Shell>
      <TopBar
        section={section}
        onGo={setSection}
        headline={money(allTime)}
        caption={`منذ البداية · ${num(live_count)} موردًا`}
      />
      <FailureBar />

      <Body>
        {coreError ? (
          <div className="mx-auto flex max-w-lg flex-col gap-3 rounded-2xl border border-r-danger/30 bg-r-danger/5 p-6">
            <p className="text-sm font-semibold text-r-danger">تعذّر الوصول إلى البيانات</p>
            <p className="text-xs leading-relaxed text-r-dim">{coreError}</p>
            <p className="text-xs leading-relaxed text-r-faint">
              الخريطة لم تُفتح في قاعدة البيانات بعد. في محرّر SQL في Supabase: شغّل
              <span className="mark"> ideas/mawarid/sql/schema.sql </span>
              لإنشاء جداولها، ثم
              <span className="mark"> ideas/mawarid/sql/grants.sql </span>
              ليُؤذن للمتصفّح بقراءتها.
            </p>
          </div>
        ) : booting ? (
          <Loading />
        ) : (
          <>
            {section === "map" && (
              <Map
                sources={sourceList}
                skills={skillList}
                links={linkList}
                income={incomeList}
                steps={stepList}
                onOpenSource={setOpen}
                onChanged={refresh}
                go={setSection}
              />
            )}

            {section === "sources" && (
              <Sources
                sources={sourceList}
                skills={skillList}
                links={linkList}
                income={incomeList}
                steps={stepList}
                onOpen={setOpen}
                onChanged={refresh}
              />
            )}

            {section === "skills" && (
              <Skills
                skills={skillList}
                sources={sourceList}
                links={linkList}
                income={incomeList}
                onOpenSource={setOpen}
                onChanged={refresh}
              />
            )}

            {section === "income" && (
              <Income income={incomeList} sources={sourceList} onChanged={refresh} />
            )}

            {section === "steps" && (
              <Steps
                steps={stepList}
                sources={sourceList}
                onOpenSource={setOpen}
                onChanged={refresh}
              />
            )}

            {section === "settings" && (
              <SettingsScreen
                key={settings.data ? "loaded" : "empty"}
                settings={settings.data ?? null}
                sources={sourceList}
                skills={skillList}
                links={linkList}
                income={incomeList}
                steps={stepList}
                onChanged={settings.refresh}
              />
            )}
          </>
        )}
      </Body>

      {live && (
        <SourceSheet
          key={live.id}
          source={live}
          skills={skillList}
          links={linkList}
          income={incomeList}
          steps={stepList}
          onClose={() => setOpen(null)}
          onEdit={() => {
            setDraft(live);
            setOpen(null);
          }}
          onChanged={refresh}
        />
      )}

      {/* نافذة التحرير تُفتح من ورقة المورد أيضًا، فمحلّها هنا لا داخل شاشة */}
      <SourceForm
        draft={draft}
        skills={skillList}
        links={linkList}
        onChange={setDraft}
        onClose={() => setDraft(null)}
        onSaved={refresh}
      />
    </Shell>
  );
}
