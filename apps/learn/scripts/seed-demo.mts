/** Tạo tài khoản dùng thử: 1 giáo viên Pro (môn Tiếng Anh + 1 lớp) và 1 học sinh.
 *  Chạy: node --env-file=.env --import tsx scripts/seed-demo.mts [mẫu] [email giáo viên] [tên đăng nhập học sinh]
 *  Ví dụ VSTEP: ... seed-demo.mts tieng-anh-vstep giaovien.vstep@example.invalid hocsinh.vstep
 *  Mật khẩu sinh ngẫu nhiên và chỉ in ra một lần. Chạy lại khi email đã có sẽ không làm gì. */
import { randomBytes } from "node:crypto";
import { Pool } from "pg";
import { poolConfig } from "../src/lib/db-config";
import { hashPassword, newJoinCode } from "../src/lib/auth";
import { TEMPLATES } from "../src/lib/templates";

const [TEMPLATE = "tieng-anh", EMAIL = "giaovien.demo@example.invalid", USERNAME = "hocsinh.demo"] = process.argv.slice(2);
const password = () => randomBytes(9).toString("base64url");
const pool = new Pool(poolConfig());
const db = await pool.connect();
try {
  await db.query("BEGIN");
  const exists = await db.query("SELECT 1 FROM learn.teacher WHERE email=$1", [EMAIL]);
  if (exists.rowCount) { console.log("Tài khoản demo đã tồn tại, không tạo lại."); await db.query("ROLLBACK"); process.exit(0); }
  const tpw = password(), spw = password();
  const { rows: [t] } = await db.query("INSERT INTO learn.teacher(email, full_name, password_hash, plan_until) VALUES ($1,$2,$3, now() + interval '1 year') RETURNING id",
    [EMAIL, "Giáo viên Demo", await hashPassword(tpw)]);
  const src = TEMPLATES.find((x) => x.key === TEMPLATE)?.subject ?? (() => { throw new Error(`Không có mẫu ${TEMPLATE}`); })();
  const { rows: [s] } = await db.query("INSERT INTO learn.subject(teacher_id,name,tagline,color,grading) VALUES ($1,$2,$3,$4,$5) RETURNING id",
    [t.id, src.name, src.tagline, src.color, JSON.stringify(src.grading)]);
  const ids = new Map<string, string>();
  for (const [i, m] of src.modules.entries()) {
    const content = m.kind === "quiz" ? m.sets : m.kind === "flashcards" ? m.cards : m.tasks;
    const config = { source: `${TEMPLATE}:${m.slug}`, visible: true, ...(m.kind === "flashcards" && m.speakLang ? { speakLang: m.speakLang } : {}) };
    const { rows: [mod] } = await db.query("INSERT INTO learn.module(subject_id,position,kind,title,descr,color,config,content) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id",
      [s.id, i, m.kind, m.title, m.desc, m.color, JSON.stringify(config), JSON.stringify(content)]);
    ids.set(m.slug, mod.id);
  }
  const exam = { minutes: src.exam!.minutes, modules: src.exam!.modules.map((x) => ids.get(x)).filter(Boolean) };
  await db.query("UPDATE learn.subject SET exam=$1 WHERE id=$2", [JSON.stringify(exam), s.id]);
  const code = newJoinCode();
  const { rows: [c] } = await db.query("INSERT INTO learn.class(teacher_id,subject_id,name,join_code) VALUES ($1,$2,$3,$4) RETURNING id", [t.id, s.id, `Lớp ${src.name}`, code]);
  await db.query("INSERT INTO learn.student(class_id, full_name, username, password_hash) VALUES ($1,$2,$3,$4)", [c.id, "Học sinh Demo", USERNAME, await hashPassword(spw)]);
  await db.query("COMMIT");
  console.log(`GIÁO VIÊN (Pro 1 năm): ${EMAIL} / ${tpw}\nHỌC SINH: mã lớp ${code} · tên đăng nhập ${USERNAME} · mật khẩu ${spw}`);
} catch (e) { await db.query("ROLLBACK"); throw e; } finally { db.release(); await pool.end(); }
