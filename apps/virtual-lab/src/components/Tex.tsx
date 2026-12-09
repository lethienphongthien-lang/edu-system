import katex from "katex";
import "katex/dist/katex.min.css";
import { useMemo } from "react";

/** Hiển thị công thức LaTeX (nội dung tĩnh do chúng ta viết, không nhận từ người dùng). */
export function Tex({ tex }: { tex: string }) {
  const html = useMemo(() => katex.renderToString(tex, { throwOnError: false, displayMode: false }), [tex]);
  return <span className="math" dangerouslySetInnerHTML={{ __html: html }} />;
}
