import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type Lang = "vi" | "en" | "bi";
export interface B {
  vi: string;
  en: string;
}
export const b = (vi: string, en: string): B => ({ vi, en });

interface Ctx {
  lang: Lang;
  setLang: (l: Lang) => void;
  /** Chuỗi ngắn (nhãn, tiêu đề). Song ngữ: "English · Tiếng Việt". */
  t: (vi: string, en: string) => string;
  s: (x: B) => string;
  /** Đoạn văn: song ngữ hiển thị tiếng Anh, dòng tiếng Việt nhỏ bên dưới. */
  p: (x: B) => ReactNode;
}

const LangCtx = createContext<Ctx>(null as unknown as Ctx);

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(() => {
    const q = new URLSearchParams(location.search).get("lang");
    return q === "vi" || q === "en" || q === "bi" ? q : (localStorage.getItem("vlab:lang") as Lang) || "vi";
  });
  useEffect(() => {
    localStorage.setItem("vlab:lang", lang);
    document.documentElement.lang = lang === "en" ? "en" : "vi";
  }, [lang]);
  const t = (vi: string, en: string) => (lang === "vi" ? vi : lang === "en" || vi === en ? en : `${en} · ${vi}`);
  const s = (x: B) => t(x.vi, x.en);
  const p = (x: B): ReactNode =>
    lang === "vi" ? x.vi : lang === "en" || x.vi === x.en ? x.en : (
      <>
        <span className="en-main">{x.en}</span>
        <span className="vi-sub">{x.vi}</span>
      </>
    );
  return <LangCtx.Provider value={{ lang, setLang, t, s, p }}>{children}</LangCtx.Provider>;
}

export const useLang = () => useContext(LangCtx);
