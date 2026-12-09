-- Schema của Phòng thí nghiệm ảo. Chạy lại nhiều lần vẫn an toàn.
-- Dùng schema riêng để không đụng bảng của app khác trong cùng database (Supabase dùng chung).
CREATE SCHEMA IF NOT EXISTS virtual_lab;

CREATE TABLE IF NOT EXISTS virtual_lab.users (
  id bigserial PRIMARY KEY,
  email text NOT NULL UNIQUE,
  name text NOT NULL,
  password_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Chỉ lưu băm của mã phiên: lộ bảng này cũng không dùng lại được phiên.
CREATE TABLE IF NOT EXISTS virtual_lab.sessions (
  token_hash text PRIMARY KEY,
  user_id bigint NOT NULL REFERENCES virtual_lab.users(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS sessions_user_idx ON virtual_lab.sessions (user_id);

CREATE TABLE IF NOT EXISTS virtual_lab.quiz_attempts (
  id bigserial PRIMARY KEY,
  user_id bigint NOT NULL REFERENCES virtual_lab.users(id) ON DELETE CASCADE,
  experiment_id text NOT NULL,
  score int NOT NULL,
  total int NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (total > 0 AND score BETWEEN 0 AND total)
);
CREATE INDEX IF NOT EXISTS quiz_attempts_user_idx ON virtual_lab.quiz_attempts (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS virtual_lab.learned_words (
  user_id bigint NOT NULL REFERENCES virtual_lab.users(id) ON DELETE CASCADE,
  term text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, term)
);

-- Mỗi lần học sinh bấm "Ghi lại": lưu kèm định nghĩa cột để xem lại mà không cần biết nội dung bài.
CREATE TABLE IF NOT EXISTS virtual_lab.measurements (
  id bigserial PRIMARY KEY,
  user_id bigint NOT NULL REFERENCES virtual_lab.users(id) ON DELETE CASCADE,
  experiment_id text NOT NULL,
  columns jsonb NOT NULL,
  row jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS measurements_user_idx ON virtual_lab.measurements (user_id, created_at DESC);

-- Khóa truy cập trực tiếp qua API công khai của Supabase (anon/authenticated). Máy chủ của app
-- kết nối bằng vai trò có quyền bỏ qua RLS nên không bị ảnh hưởng.
ALTER TABLE virtual_lab.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE virtual_lab.sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE virtual_lab.quiz_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE virtual_lab.learned_words ENABLE ROW LEVEL SECURITY;
ALTER TABLE virtual_lab.measurements ENABLE ROW LEVEL SECURITY;
