import type { Assessment } from "@/lib/assessment";
import { formatScore } from "@/lib/format";

export function AssessmentResult({ detail, actions }: { detail: Assessment; actions?: React.ReactNode }) {
  return (
    <>
      <div className="vx-card learn-score">
        <div><p className="vx-muted">Điểm số</p><strong className="vx-big">{formatScore(detail.score)} <small>/ {formatScore(detail.scale)}</small></strong></div>
        <div><p className="vx-muted">Số câu đúng</p><strong>{detail.correct}/{detail.total}</strong></div>
        <div><p className="vx-muted">Xếp loại</p><strong>{detail.level}</strong></div>
        {actions && <div className="vx-row">{actions}</div>}
      </div>
      {detail.parts.length > 1 && (
        <div className="vx-card vx-table-scroll">
          <table className="vx-table"><thead><tr><th>Phần thi</th><th>Số câu đúng</th></tr></thead>
            <tbody>{detail.parts.map((p, i) => <tr key={i}><td>{p.title}</td><td>{p.correct}/{p.total}</td></tr>)}</tbody>
          </table>
        </div>
      )}
      <h2 className="ui-section">Xem lại câu trả lời</h2>
      <div className="ui-list">
        {detail.review.map(({ key, question, chosen, set }, index) => (
          <details className="vx-card learn-review" key={key}>
            <summary>
              <span>{index + 1}. {question.q}</span>
              <small className={chosen === question.answer ? "vx-ok" : chosen === null ? "vx-muted" : "vx-danger"}>{chosen === null ? "Bỏ trống" : chosen === question.answer ? "Đúng" : "Sai"}</small>
            </summary>
            <p className="vx-muted vx-sm">{set}</p>
            <p><b>Bạn chọn</b> · {chosen === null ? "Bỏ trống" : question.options[chosen]}</p>
            <p><b>Đáp án</b> · {question.options[question.answer]}</p>
            {question.explain && <p>{question.explain}</p>}
          </details>
        ))}
      </div>
    </>
  );
}
