import { getViewer } from "@/lib/auth";
import { logout } from "@/lib/actions";
import { academics, attendance, currentPeriod, doan, schoolSummary } from "@/lib/queries";
import { fmtDateTime } from "@/lib/dates";
import { BarList, Columns, Stat } from "@/components/ui";

export const dynamic = "force-dynamic";

const loginUrl = () => `${(process.env.EDUCONNECT_URL ?? "http://localhost:3001").replace(/\/$/, "")}/login`;
const ROLE = { PRINCIPAL: "Hiệu trưởng", VICE_PRINCIPAL: "Hiệu phó", SUPERADMIN: "Quản trị tối cao" } as const;

export default async function Home() {
  const viewer = await getViewer();
  if (viewer.status === "anonymous") {
    return (
      <div className="center">
        <h1>Tổng quan nhà trường</h1>
        <p className="sub">Đăng nhập bằng tài khoản Hiệu trưởng hoặc Hiệu phó. Sau khi đăng nhập, quay lại trang này.</p>
        <a className="primary" href={loginUrl()}>Đăng nhập</a>
      </div>
    );
  }
  if (viewer.status === "forbidden") {
    return (
      <div className="center">
        <h1>Không có quyền xem</h1>
        <p className="sub">Tài khoản {viewer.name} không có quyền xem dashboard (chỉ Hiệu trưởng, Hiệu phó và Quản trị tối cao).</p>
        <form action={logout}><button className="link">Đăng xuất</button></form>
      </div>
    );
  }

  const period = await currentPeriod();
  if (!period) {
    return <main><h1>Tổng quan nhà trường</h1><p className="empty">Chưa có năm học nào trong hệ thống.</p></main>;
  }
  const summary = await schoolSummary(period.year.id);
  const [att, acad, youth] = await Promise.all([
    attendance(summary.students),
    period.term ? academics(period.term.id) : Promise.resolve(null),
    doan(),
  ]);

  return (
    <main>
      <header className="top">
        <div>
          <h1>Tổng quan nhà trường</h1>
          <div className="sub">Năm học {period.year.yearName}{period.term ? ` · ${period.term.termName}` : ""} · số liệu cập nhật theo thời gian thực</div>
        </div>
        <div className="sub">
          {ROLE[viewer.role]} {viewer.name} · <form action={logout} style={{ display: "inline" }}><button className="link">Đăng xuất</button></form>
        </div>
      </header>

      <div className="grid">
        <Stat label="Học sinh" value={summary.students} />
        <Stat label="Lớp" value={summary.classes} />
        <Stat label="Giáo viên" value={summary.teachers} />
      </div>

      <h2>Chuyên cần</h2>
      <div className="grid">
        <Stat label="Vắng hôm nay" value={att.today} note={`${att.rate.toFixed(1)}% học sinh · ${att.unexcusedToday} không phép`} />
      </div>
      <div className="grid wide" style={{ marginTop: 12 }}>
        <Columns title="Học sinh vắng 7 ngày gần nhất" bars={att.trend} />
        <BarList title="Lớp có nhiều học sinh vắng nhất (7 ngày)" bars={att.worstClasses} />
      </div>

      <h2>Học lực{period.term ? ` · ${period.term.termName}` : ""}</h2>
      {acad ? (
        <>
          <div className="grid">
            <Stat label="Điểm trung bình các môn" value={acad.overall === null ? "—" : acad.overall.toFixed(2)} note={`${acad.totalMarks} điểm trung bình môn`} />
            <Stat label="Môn đã có điểm" value={acad.entering.total ? `${Math.round((acad.entering.done / acad.entering.total) * 100)}%` : "—"} note={`${acad.entering.done}/${acad.entering.total} môn-lớp đã nhập điểm`} />
          </div>
          <div className="grid wide" style={{ marginTop: 12 }}>
            <BarList title="Phân bố điểm trung bình môn (số lượt)" bars={acad.distribution} />
            <BarList title="Lớp có điểm trung bình thấp nhất" bars={acad.lowestClasses} decimals={2} />
          </div>
        </>
      ) : <p className="empty">Chưa có học kỳ.</p>}

      <h2>Đoàn thanh niên</h2>
      <div className="grid">
        <Stat label="Đoàn viên" value={youth.doanVien} note={`${youth.thanhNien} thanh niên chưa vào Đoàn`} />
        <Stat label="Hoạt động 30 ngày" value={youth.activities} note={`${youth.checkins} lượt điểm danh`} />
        <Stat label="Vi phạm nề nếp 30 ngày" value={youth.violations} />
      </div>
      <div className="grid wide" style={{ marginTop: 12 }}>
        <div className="card">
          <h3>Hoạt động sắp tới</h3>
          {youth.upcoming.length === 0 ? <p className="empty">Chưa có hoạt động nào được lên lịch.</p> : (
            <ul className="plain">
              {youth.upcoming.map((a) => (
                <li key={a.id}><span>{a.title}<br /><span className="sub">{a.location}</span></span><span className="sub">{fmtDateTime(a.startAt)}</span></li>
              ))}
            </ul>
          )}
        </div>
        <BarList title="Thi đua chi đoàn (30 ngày, điểm)" bars={youth.emulation} />
        <BarList title="Vi phạm nề nếp theo loại (30 ngày)" bars={youth.violationTypes} />
      </div>
    </main>
  );
}
