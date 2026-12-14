-- Schema của hệ thống học/thi (SaaS). Chạy lại nhiều lần vẫn an toàn.
-- Dùng schema riêng `learn` trong cùng database với Phòng thí nghiệm ảo (virtual_lab).
CREATE SCHEMA IF NOT EXISTS learn;

CREATE TABLE IF NOT EXISTS learn.teacher (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email         text NOT NULL UNIQUE,
  full_name     text NOT NULL,
  password_hash text NOT NULL,
  plan_until    timestamptz,
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS learn.subject (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id uuid NOT NULL REFERENCES learn.teacher(id) ON DELETE CASCADE,
  name       text NOT NULL,
  tagline    text NOT NULL DEFAULT '',
  color      text NOT NULL DEFAULT '#1945a6',
  grading    jsonb NOT NULL,
  exam       jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS subject_teacher ON learn.subject(teacher_id);

CREATE TABLE IF NOT EXISTS learn.module (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id uuid NOT NULL REFERENCES learn.subject(id) ON DELETE CASCADE,
  position   int  NOT NULL DEFAULT 0,
  kind       text NOT NULL CHECK (kind IN ('quiz','writing','speaking','flashcards')),
  title      text NOT NULL,
  descr      text NOT NULL DEFAULT '',
  color      text NOT NULL DEFAULT '#1945a6',
  config     jsonb NOT NULL DEFAULT '{}',
  content    jsonb NOT NULL DEFAULT '[]',
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS module_subject ON learn.module(subject_id, position);

CREATE TABLE IF NOT EXISTS learn.class (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id uuid NOT NULL REFERENCES learn.teacher(id) ON DELETE CASCADE,
  subject_id uuid NOT NULL REFERENCES learn.subject(id) ON DELETE CASCADE,
  name       text NOT NULL,
  join_code  text NOT NULL UNIQUE,
  join_open  boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS class_teacher ON learn.class(teacher_id);

CREATE TABLE IF NOT EXISTS learn.student (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id      uuid NOT NULL REFERENCES learn.class(id) ON DELETE CASCADE,
  full_name     text NOT NULL,
  username      text,
  password_hash text,
  via_qr        boolean NOT NULL DEFAULT false,
  created_at    timestamptz NOT NULL DEFAULT now(),
  UNIQUE (class_id, username)
);

CREATE TABLE IF NOT EXISTS learn.session (
  token_hash text PRIMARY KEY,
  kind       text NOT NULL CHECK (kind IN ('teacher','student')),
  user_id    uuid NOT NULL,
  expires_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS session_exp ON learn.session(expires_at);

CREATE TABLE IF NOT EXISTS learn.attempt (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES learn.student(id) ON DELETE CASCADE,
  module_id  uuid REFERENCES learn.module(id) ON DELETE SET NULL,
  title      text NOT NULL,
  correct    int NOT NULL,
  total      int NOT NULL,
  score      numeric(4,1) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS attempt_student ON learn.attempt(student_id, created_at DESC);

-- Đơn mua gói Pro qua payOS. order_code là mã số nguyên gửi cho payOS.
CREATE TABLE IF NOT EXISTS learn.orders (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id      uuid NOT NULL REFERENCES learn.teacher(id) ON DELETE CASCADE,
  order_code      bigint NOT NULL UNIQUE,
  months          int NOT NULL,
  amount          int NOT NULL,
  status          text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','paid','cancelled')),
  checkout_url    text,
  payment_link_id text,
  paid_at         timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS orders_teacher ON learn.orders(teacher_id, created_at DESC);


ALTER TABLE learn.attempt ALTER COLUMN score TYPE numeric;
ALTER TABLE learn.attempt ADD COLUMN IF NOT EXISTS mode text NOT NULL DEFAULT 'quiz';
ALTER TABLE learn.attempt ADD COLUMN IF NOT EXISTS detail jsonb;
ALTER TABLE learn.attempt ADD COLUMN IF NOT EXISTS submission_key uuid;
CREATE UNIQUE INDEX IF NOT EXISTS attempt_submission ON learn.attempt(student_id, submission_key);

CREATE TABLE IF NOT EXISTS learn.exam_session (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id    uuid NOT NULL REFERENCES learn.student(id) ON DELETE CASCADE,
  snapshot      jsonb NOT NULL,
  picked        jsonb NOT NULL DEFAULT '{}',
  started_at    timestamptz NOT NULL DEFAULT clock_timestamp(),
  expires_at    timestamptz NOT NULL,
  result_id     uuid REFERENCES learn.attempt(id) ON DELETE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS exam_session_active ON learn.exam_session(student_id) WHERE result_id IS NULL;

CREATE TABLE IF NOT EXISTS learn.writing_submission (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id    uuid NOT NULL REFERENCES learn.student(id) ON DELETE CASCADE,
  module_id     uuid REFERENCES learn.module(id) ON DELETE SET NULL,
  task_id       text NOT NULL,
  title         text NOT NULL,
  prompt        text NOT NULL,
  body          text NOT NULL,
  word_count    int NOT NULL,
  scale         numeric NOT NULL,
  score         numeric,
  feedback      text,
  submitted_at  timestamptz NOT NULL DEFAULT now(),
  reviewed_at   timestamptz,
  UNIQUE (student_id, module_id, task_id)
);
CREATE INDEX IF NOT EXISTS writing_student ON learn.writing_submission(student_id, submitted_at DESC);

-- Các lượt thi phiên bản trước lưu một dòng theo mô-đun.
UPDATE learn.attempt SET mode='exam'
WHERE mode='quiz' AND detail IS NULL AND title LIKE 'Thi thử · %';

CREATE TABLE IF NOT EXISTS learn.login_budget (
  bucket     text PRIMARY KEY,
  count      int NOT NULL,
  expires_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS login_budget_expiration ON learn.login_budget(expires_at);
