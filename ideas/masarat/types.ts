export type Settings = {
  owner_name: string;
  read_font: string;
  /** حجم خطّ الكتابة بالبكسل */
  read_size: number;
  /** اشتقاق كلمة القفل وملحها؛ فارغان يعني لا قفل */
  lock_hash: string | null;
  lock_salt: string | null;
  /** يُقفل بعد هذه الدقائق من السكون؛ صفرٌ يعني عند الخروج منه */
  lock_minutes: number;
};

export type Topic = {
  id: string;
  title: string;
  summary: string | null;
  is_pinned: boolean;
  is_archived: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type Note = {
  id: string;
  topic_id: string;
  body: string;
  created_at: string;
  updated_at: string;
};

export type Task = {
  id: string;
  topic_id: string;
  /** فارغٌ في الرئيسة، ومعرّفُ أمّها في الفرعيّة */
  parent_id: string | null;
  title: string;
  done: boolean;
  done_on: string | null;
  due_date: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
};
