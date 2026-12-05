import { dayName, type Grid } from "@/lib/queries/timetable";

/** Lưới thời khóa biểu: hàng là tiết, cột là thứ. `show` chọn các dòng phụ hiển thị trong ô. */
export function TimetableGrid({ g, show }: { g: Grid; show: ("class" | "teacher" | "room")[] }) {
  if (g.periods.length === 0) return <p className="empty">Chưa có thời khóa biểu cho lựa chọn này.</p>;
  return (
    <div className="tbl-wrap">
      <table className="tt">
        <thead><tr><th className="p">Tiết</th>{g.days.map((d) => <th key={d}>{dayName(d)}</th>)}</tr></thead>
        <tbody>
          {g.periods.map((p) => (
            <tr key={p}>
              <th className="p">{p}</th>
              {g.days.map((d) => {
                const cs = g.cells.get(`${d}-${p}`);
                if (!cs?.length) return <td key={d} className="empty-cell" />;
                return (
                  <td key={d} className={cs[0].activity ? "act" : undefined}>
                    {cs.map((c, i) => (
                      <div key={i} style={i ? { marginTop: 6, paddingTop: 6, borderTop: "1px dashed var(--line)" } : undefined}>
                        <b>{c.subject}</b>
                        {show.includes("class") && c.className ? <span>{c.className}</span> : null}
                        {show.includes("teacher") && c.teacher ? <span>{c.teacher}</span> : null}
                        {show.includes("room") && c.room ? <span>Phòng {c.room}</span> : null}
                      </div>
                    ))}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
