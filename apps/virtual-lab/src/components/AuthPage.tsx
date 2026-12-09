import { useState } from "react";
import { ApiError } from "../lib/api";
import { useAuth } from "../lib/auth";
import { useLang, type Lang } from "../lib/lang";
import { SubjectIcon } from "./Icons";

const LANGS: [Lang, string][] = [["vi", "VI"], ["en", "EN"], ["bi", "VI · EN"]];

export function AuthPage() {
  const { t, lang, setLang } = useLang();
  const { login, register } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("register");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const messages: Record<string, string> = {
    invalid_name: t("Hãy nhập tên của bạn (tối đa 60 ký tự).", "Please enter your name (60 characters at most)."),
    invalid_email: t("Email chưa đúng định dạng.", "That email address does not look right."),
    weak_password: t("Mật khẩu cần từ 8 đến 72 ký tự.", "Your password needs 8 to 72 characters."),
    email_taken: t("Email này đã có tài khoản. Hãy đăng nhập.", "This email already has an account. Please log in."),
    invalid_credentials: t("Email hoặc mật khẩu chưa đúng.", "Wrong email or password."),
    rate_limited: t("Bạn thử quá nhiều lần. Hãy chờ vài phút rồi thử lại.", "Too many attempts. Please wait a few minutes."),
    server_error: t("Máy chủ đang gặp sự cố. Hãy thử lại sau.", "The server had a problem. Please try again later."),
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (mode === "login") await login(email, password);
      else await register(name, email, password);
    } catch (err) {
      setError(messages[err instanceof ApiError ? err.code : "server_error"] ?? messages.server_error);
    } finally {
      setBusy(false);
    }
  };

  const reg = mode === "register";
  return (
    <div className="auth">
      <div className="auth-side">
        <div className="auth-brand">
          <span className="logo"><SubjectIcon subject="hoa" size={22} /></span>
          <b>{t("Phòng thí nghiệm ảo", "Virtual Lab")}</b>
        </div>
        <h1>{t("Tự tay làm thí nghiệm, tự tìm ra quy luật.", "Run the experiment. Find the rule yourself.")}</h1>
        <ul>
          <li>{t("30 thí nghiệm Vật lý, Hóa học, Sinh học", "30 Physics, Chemistry and Biology experiments")}</li>
          <li>{t("Từ vựng tiếng Anh khoa học, có phát âm", "Science English vocabulary with audio")}</li>
          <li>{t("Lưu tiến độ và lịch sử học của riêng bạn", "Your own saved progress and learning history")}</li>
        </ul>
      </div>

      <main className="auth-main">
        <div className="seg lang auth-lang" role="group" aria-label="Language">
          {LANGS.map(([k, label]) => <button key={k} className={lang === k ? "on" : ""} onClick={() => setLang(k)}>{label}</button>)}
        </div>
        <form className="auth-form" onSubmit={submit}>
          <h2>{reg ? t("Tạo tài khoản", "Create your account") : t("Đăng nhập", "Log in")}</h2>
          <p className="muted">{reg ? t("Đăng ký để bắt đầu học và lưu lại lịch sử của bạn.", "Sign up to start learning and keep your history.") : t("Chào mừng bạn quay lại.", "Welcome back.")}</p>

          {reg && (
            <label>
              {t("Tên của bạn", "Your name")}
              <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={60} required />
            </label>
          )}
          <label>
            Email
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
          </label>
          <label>
            {t("Mật khẩu", "Password")}
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={reg ? "new-password" : "current-password"} minLength={reg ? 8 : undefined} maxLength={72} required />
            {reg && <small className="muted">{t("Ít nhất 8 ký tự.", "At least 8 characters.")}</small>}
          </label>

          {error && <p className="auth-error" role="alert">{error}</p>}
          <button className="btn primary block" disabled={busy}>{busy ? "…" : reg ? t("Đăng ký và bắt đầu học", "Sign up and start") : t("Đăng nhập", "Log in")}</button>

          <p className="auth-switch">
            {reg ? t("Đã có tài khoản? ", "Already have an account? ") : t("Chưa có tài khoản? ", "No account yet? ")}
            <button type="button" className="link" onClick={() => (setMode(reg ? "login" : "register"), setError(""))}>
              {reg ? t("Đăng nhập", "Log in") : t("Đăng ký", "Sign up")}
            </button>
          </p>
        </form>
      </main>
    </div>
  );
}
