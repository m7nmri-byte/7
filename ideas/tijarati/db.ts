import { supabase } from "@/lib/supabase";
import { reportWrite } from "@/lib/failures";
import type {
  Category,
  Customer,
  Expense,
  Item,
  Move,
  Payment,
  Purchase,
  PurchaseLine,
  Sale,
  SaleLine,
  Settings,
  Stock,
} from "./types";

/**
 * عطب قراءةٍ أو كتابة: يُبلَّغ سجلّ النظام ثم يُرفع.
 * فالحذف الذي يُرفض لا يمضي بصمت وإن نسي المنادي مَسكه.
 */
function fail(message: string) {
  reportWrite("tijarati", message);
  return new Error(message);
}

async function all<T>(table: string, order = "created_at", asc = false): Promise<T[]> {
  const { data, error } = await supabase
    .from(table)
    .select("*")
    .order(order, { ascending: asc });
  if (error) throw fail(error.message);
  return (data ?? []) as T[];
}

export const fetchCategories = () => all<Category>("tij_categories", "sort_order", true);
export const fetchItems = () => all<Item>("tij_items", "name", true);
export const fetchCustomers = () => all<Customer>("tij_customers", "name", true);
export const fetchPurchases = () => all<Purchase>("tij_purchases", "bought_on");
export const fetchExpenses = () => all<Expense>("tij_expenses", "spent_on");
export const fetchPayments = () => all<Payment>("tij_payments", "paid_on");
export const fetchSales = () => all<Sale>("tij_sales", "sold_on");
export const fetchSaleLines = () => all<SaleLine>("tij_sale_lines", "id", true);
export const fetchStock = () => all<Stock>("tij_stock", "item_id", true);

export async function fetchSettings(): Promise<Settings | null> {
  const { data, error } = await supabase.from("tij_settings").select("*").maybeSingle();
  if (error) throw fail(error.message);
  return (data as Settings) ?? null;
}

export async function saveSettings(patch: Partial<Settings>) {
  const { error } = await supabase.from("tij_settings").update(patch).eq("id", true);
  if (error) throw fail(error.message);
}

export async function fetchMoves(itemId: string) {
  const { data, error } = await supabase
    .from("tij_moves")
    .select("*")
    .eq("item_id", itemId)
    .order("moved_on", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) throw fail(error.message);
  return (data ?? []) as Move[];
}

export async function fetchPurchaseLines(purchaseId: string) {
  const { data, error } = await supabase
    .from("tij_purchase_lines")
    .select("*")
    .eq("purchase_id", purchaseId);
  if (error) throw fail(error.message);
  return (data ?? []) as PurchaseLine[];
}

export async function save(table: string, row: Record<string, unknown>) {
  const { data, error } = await supabase.from(table).upsert(row).select().single();
  if (error) throw fail(error.message);
  return data;
}

export async function remove(table: string, id: string) {
  const { error } = await supabase.from(table).delete().eq("id", id);
  if (error) throw fail(error.message);
}

export async function patch(table: string, id: string, values: Record<string, unknown>) {
  const { error } = await supabase.from(table).update(values).eq("id", id);
  if (error) throw fail(error.message);
}

/** إدراج عدّة صفوف دفعةً واحدة — بنود فاتورة أو حركات مخزون */
export async function insertMany(table: string, rows: Record<string, unknown>[]) {
  if (!rows.length) return;
  const { error } = await supabase.from(table).insert(rows);
  if (error) throw fail(error.message);
}
