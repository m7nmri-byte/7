export type Settings = {
  writer_name: string;
  /** هدف الكلمات في اليوم؛ صفرٌ يعني لا هدف */
  daily_goal: number;
  read_font: string;
  /** حجم خطّ الكتابة بالبكسل */
  read_size: number;
  /** اشتقاق كلمة القفل وملحها؛ فارغان يعني لا قفل */
  lock_hash: string | null;
  lock_salt: string | null;
  /** يُقفل بعد هذه الدقائق من السكون؛ صفرٌ يعني عند إغلاق اللسان */
  lock_minutes: number;
};

export type Entry = {
  id: string;
  /** اليوم الذي تنتمي إليه الكتابة — YYYY-MM-DD */
  entry_date: string;
  title: string | null;
  body: string;
  /** ١..٥، وnull يعني لم يُذكر */
  mood: number | null;
  is_pinned: boolean;
  created_at: string;
  updated_at: string;
};
