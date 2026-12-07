# Dashboard lãnh đạo

`apps/dashboard` (`@edu/dashboard`): trang tổng quan **chỉ đọc** cho **Hiệu trưởng và Hiệu phó** (vai trò `PRINCIPAL`, `VICE_PRINCIPAL` của EduConnect) và **Quản trị tối cao** (`superAdmin` của Cổng Đoàn). ADMIN thường không tự động được xem.

## Nội dung (bản đầu)

- **Tổng quát:** số học sinh, lớp, giáo viên của năm học đang diễn ra.
- **Chuyên cần:** học sinh vắng hôm nay (kèm tỷ lệ, số không phép), xu hướng 7 ngày, lớp vắng nhiều nhất. Đếm theo học sinh, không theo tiết.
- **Học lực (học kỳ hiện tại):** điểm trung bình các môn, phân bố điểm trung bình môn, lớp thấp nhất, tiến độ nhập điểm (môn-lớp đã có điểm).
- **Đoàn:** đoàn viên và thanh niên, hoạt động và lượt điểm danh 30 ngày, hoạt động sắp tới, thi đua chi đoàn, vi phạm nề nếp theo loại.

Số liệu truy vấn trực tiếp mỗi lần mở trang, không cache. Trường quy mô THPT chưa cần cache; khi chậm thì thêm cache ngắn ở `src/lib/queries.ts`.

## Đăng nhập

Dashboard có **trang đăng nhập riêng**: nhập tên đăng nhập và mật khẩu của tài khoản dùng chung, đúng người được xem thì đặt cookie `edu_sso`, nên Cổng Đoàn và EduConnect cũng tự nhận phiên. Tài khoản đang dùng mật khẩu được cấp (`mustChangePassword`) phải đổi mật khẩu ở EduConnect trước. Giới hạn nhập sai (8 lần/15 phút) đếm trong bộ nhớ từng instance vì dashboard không ghi được vào DB. Có thể đăng nhập ở EduConnect rồi mở dashboard như trước.

Không có phiên riêng. Dashboard đọc cookie `edu_sso` (xem [dang-nhap-mot-lan.md](dang-nhap-mot-lan.md)) rồi kiểm tra lại trong DB ở mỗi yêu cầu: tài khoản còn hoạt động, không bị khóa tạm, mật khẩu chưa đổi, chưa "đăng xuất mọi nơi", và có vai trò được phép.
Chưa đăng nhập thì trang chỉ có nút sang EduConnect. **Bắt buộc đặt `EDU_SSO_SECRET` giống hai app kia**, nếu không không ai vào được.

## Dữ liệu

Dùng lại nguyên schema Prisma của EduConnect (đã có cả `edu` và bản sao `Doan*` của `public`): `npm run db:schema` sinh `apps/dashboard/prisma/schema.prisma` từ `apps/educonnect/prisma/schema.prisma` (tệp sinh ra, đã gitignore). Dashboard không có migration và không ghi dữ liệu.

**Nên dùng tài khoản database chỉ có quyền đọc** cho `DATABASE_URL` của dashboard:

```sql
CREATE ROLE dashboard_ro LOGIN PASSWORD '...';
GRANT CONNECT ON DATABASE <tên_db> TO dashboard_ro;
GRANT USAGE ON SCHEMA public, edu TO dashboard_ro;
GRANT SELECT ON ALL TABLES IN SCHEMA public, edu TO dashboard_ro;
ALTER DEFAULT PRIVILEGES IN SCHEMA public, edu GRANT SELECT ON TABLES TO dashboard_ro;
```

## Triển khai

Project Vercel riêng, Root Directory `apps/dashboard`, bật "Include source files outside of the Root Directory", domain `lanhdao.sonhahub.cloud`. Biến môi trường: xem `apps/dashboard/.env.example` (`DATABASE_URL`, `DIRECT_URL`, `EDU_SSO_SECRET`, `SSO_COOKIE_DOMAIN=.sonhahub.cloud`, `EDUCONNECT_URL`, `DOAN_URL`).

## Chạy local (database riêng, không đụng Supabase)

`apps/*/.env` của Doan và EduConnect có thể đang trỏ tới database thật, nên môi trường thử dùng Postgres cục bộ riêng:

```bash
docker run -d --name edu-dev-pg -e POSTGRES_USER=edu -e POSTGRES_PASSWORD=edu -e POSTGRES_DB=edu \
  -p 127.0.0.1:55432:5432 -v edu-dev-pgdata:/var/lib/postgresql/data postgres:17
psql postgresql://edu:edu@127.0.0.1:55432/edu -c 'ALTER ROLE edu SET search_path = public'   # tránh trùng tên schema "edu"
```

Tạo `.env.localdev` ở gốc repo (gitignore) gồm `DATABASE_URL`/`DIRECT_URL` trỏ `127.0.0.1:55432`, `AUTH_SECRET`, `JWT_SECRET`,
`EDU_SSO_SECRET` (**≥ 32 ký tự**, dưới mức đó SSO tự tắt) và `SSO_COOKIE_DOMAIN` để **trống** (đặt `.sonhahub.cloud` thì cookie không dùng được trên localhost). Rồi nạp bảng và dữ liệu:

```bash
set -a; . ./.env.localdev; set +a
(cd apps/doan && npm run db:push && npm run db:seed)          # schema public + dữ liệu demo (xóa dữ liệu có sẵn!)
(cd apps/educonnect && bash scripts/db-deploy.sh && npm run seed && npx tsx scripts/dev-superadmin.ts)
(cd apps/doan && npx next dev -p 3000) &
(cd apps/educonnect && npx next dev -p 3001) &
(cd apps/dashboard && npx next dev -p 3002) &              # dashboard cũng đọc apps/dashboard/.env
```

Tài khoản thử: `superadmin` / `superadmin@2026` (Cổng Đoàn, EduConnect, Dashboard), `hieutruong@sonha.edu.vn` / `test123` (Hiệu trưởng). Đăng nhập ở một app thì các app còn lại tự nhận (cùng host `localhost`, khác cổng).

## Chưa làm

Khối thư viện, lịch thi, sức khỏe hệ thống; lọc theo khối/lớp; xuất báo cáo; cache; quay lại dashboard sau khi đăng nhập ở EduConnect.

## Phân quyền (chỉ Quản trị tối cao)

Mục **Phân quyền** trong menu avatar (PC và điện thoại) mở `/phan-quyen`: bảng tài khoản dùng chung kèm vai trò ở từng app (EduConnect: `edu."User".roles`, Cổng Đoàn: `public."User".role`, Thư viện: `library."SharedAccount".role`), có lọc theo app, vai trò và tìm kiếm. Trang **chỉ xem**: bấm một tài khoản mở hộp thoại xem vai trò ở từng app, kèm nút sang trang `/phan-quyen` của app đó để đổi (mỗi app có trang Phân quyền riêng, chỉ Admin app đó vào được). Cột Thư viện cần `GRANT USAGE ON SCHEMA library` và `SELECT` trên `library."SharedAccount"` cho `dashboard_ro`; thiếu thì cột để trống và trang báo rõ.
