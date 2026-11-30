"use client";

import { useEffect, useMemo, useState } from "react";
import {
  fetchCategories,
  fetchCustomers,
  fetchExpenses,
  fetchItems,
  fetchPayments,
  fetchPurchases,
  fetchSaleLines,
  fetchSales,
  fetchSettings,
  fetchStock,
} from "./db";
import { useLive } from "./hooks";
import { customerBalance, isLow, setCurrency } from "./money";
import { Body, FailureBar, Loading, PageHead, Shell } from "./ui";
import { Sidebar } from "./Sidebar";
import { navItem, type SectionKey } from "./nav";
import { Home } from "./screens/Home";
import { NewSale } from "./screens/NewSale";
import { Sales } from "./screens/Sales";
import { Inventory } from "./screens/Inventory";
import { Purchases } from "./screens/Purchases";
import { Customers } from "./screens/Customers";
import { Expenses } from "./screens/Expenses";
import { Reports } from "./screens/Reports";
import { SettingsScreen } from "./screens/SettingsScreen";

export default function TijaratiView() {
  const [section, setSection] = useState<SectionKey>("home");

  const settings = useLive("tij_settings", fetchSettings);
  const items = useLive("tij_items", fetchItems);
  const stock = useLive("tij_moves", fetchStock);
  const categories = useLive("tij_categories", fetchCategories);
  const customers = useLive("tij_customers", fetchCustomers);
  const sales = useLive("tij_sales", fetchSales);
  const lines = useLive("tij_sale_lines", fetchSaleLines);
  const expenses = useLive("tij_expenses", fetchExpenses);
  const payments = useLive("tij_payments", fetchPayments);
  const purchases = useLive("tij_purchases", fetchPurchases);

  /** العملة من الإعدادات — تُضبط في تأثير لا في تصيير */
  const currency = settings.data?.currency;
  useEffect(() => {
    setCurrency(currency);
  }, [currency]);

  const refreshAll = () => {
    items.refresh();
    stock.refresh();
    sales.refresh();
    lines.refresh();
    customers.refresh();
    payments.refresh();
    expenses.refresh();
    purchases.refresh();
    categories.refresh();
  };

  const itemList = useMemo(() => items.data ?? [], [items.data]);
  const stockList = useMemo(() => stock.data ?? [], [stock.data]);
  const saleList = useMemo(() => sales.data ?? [], [sales.data]);
  const lineList = useMemo(() => lines.data ?? [], [lines.data]);
  const custList = useMemo(() => customers.data ?? [], [customers.data]);
  const payList = useMemo(() => payments.data ?? [], [payments.data]);

  /** شارات القائمة: ما يحتاج تصرّفًا فقط، لا كل عدد */
  const badges = useMemo(() => {
    const levels = new Map(stockList.map((s) => [s.item_id, Number(s.qty)]));
    const low = itemList.filter(
      (i) => i.is_active && isLow(i, levels.get(i.id) ?? 0, settings.data ?? null),
    ).length;
    const owing = custList.filter(
      (c) => customerBalance(c.id, saleList, lineList, payList) > 0,
    ).length;
    return { inventory: low, customers: owing };
  }, [itemList, stockList, custList, saleList, lineList, payList, settings.data]);

  const item = navItem(section);
  const coreError = settings.error ?? items.error ?? stock.error;
  const booting = settings.loading || items.loading || stock.loading;

  return (
    <Shell
      nav={
        <Sidebar
          section={section}
          onGo={setSection}
          settings={settings.data ?? null}
          badges={badges}
        />
      }
    >
      {/* الرئيسة تحمل اسم النشاط، فلا يتكرّر العنوان في الترويسة وتحتها */}
      <PageHead
        title={section === "home" ? settings.data?.business_name || "تجارتي" : item.title}
        subtitle={item.subtitle}
      />
      <FailureBar />

      <Body>
        {coreError ? (
          <div className="mx-auto flex max-w-lg flex-col gap-3 rounded-2xl border border-t-danger/30 bg-t-danger/5 p-6">
            <p className="text-sm font-semibold text-t-danger">تعذّر الوصول إلى البيانات</p>
            <p className="text-xs leading-relaxed text-t-dim">{coreError}</p>
            <p className="text-xs leading-relaxed text-t-faint">
              جداول هذا النظام موجودة، لكنّها بلا صلاحيات للمتصفّح بعد. أمرها في
              ideas/tijarati/sql/grants.sql
            </p>
          </div>
        ) : booting ? (
          <Loading />
        ) : (
          <>
            {section === "home" && (
              <Home
                settings={settings.data ?? null}
                items={itemList}
                stock={stockList}
                sales={saleList}
                lines={lineList}
                expenses={expenses.data ?? []}
                customers={custList}
                payments={payList}
                go={(s) => setSection(s as SectionKey)}
              />
            )}

            {section === "sell" && (
              <NewSale
                items={itemList}
                stock={stockList}
                customers={custList}
                settings={settings.data ?? null}
                onChanged={refreshAll}
              />
            )}

            {section === "sales" && (
              <Sales
                sales={saleList}
                lines={lineList}
                items={itemList}
                customers={custList}
                settings={settings.data ?? null}
                onChanged={refreshAll}
              />
            )}

            {section === "inventory" && (
              <Inventory
                items={itemList}
                stock={stockList}
                categories={categories.data ?? []}
                settings={settings.data ?? null}
                onChanged={refreshAll}
              />
            )}

            {section === "purchases" && (
              <Purchases
                purchases={purchases.data ?? []}
                items={itemList}
                onChanged={refreshAll}
              />
            )}

            {section === "customers" && (
              <Customers
                customers={custList}
                sales={saleList}
                lines={lineList}
                payments={payList}
                onChanged={refreshAll}
              />
            )}

            {section === "expenses" && (
              <Expenses expenses={expenses.data ?? []} onChanged={refreshAll} />
            )}

            {section === "reports" && (
              <Reports
                sales={saleList}
                lines={lineList}
                expenses={expenses.data ?? []}
                items={itemList}
                customers={custList}
                payments={payList}
                settings={settings.data ?? null}
              />
            )}

            {section === "settings" && (
              <SettingsScreen
                key={settings.data ? "loaded" : "empty"}
                settings={settings.data ?? null}
                onChanged={settings.refresh}
              />
            )}
          </>
        )}
      </Body>
    </Shell>
  );
}
