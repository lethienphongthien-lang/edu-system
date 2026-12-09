# Phòng thí nghiệm ảo (`@edu/virtual-lab`)

Ứng dụng học Lý, Hóa, Sinh qua thí nghiệm mô phỏng (30 bài, song ngữ Việt - Anh). Học sinh phải **đăng ký tài khoản** mới vào học; tiến độ, điểm kiểm tra, từ vựng đã thuộc và số liệu đã ghi được lưu trên máy chủ.

## Kiến trúc

- `src/`: giao diện Vite + React + TypeScript.
- `server/`: API Hono (Node), cổng `3006`. Tài khoản riêng của app, **không** dùng chung đăng nhập một lần với các app khác.
- Cơ sở dữ liệu: PostgreSQL, schema riêng `virtual_lab` (xem `server/schema.sql`; bật RLS cho mọi bảng). Dev: database local `virtual_lab`. Production: Supabase.

## Chạy trên máy dev

```bash
npm run db:setup -w @edu/virtual-lab   # tạo database virtual_lab + schema + bảng (chạy lại vẫn an toàn)
npm run dev:virtual-lab                # giao diện :3005 + API :3006 (Vite chuyển /api sang API)
```

Dev kết nối PostgreSQL qua socket Unix `/var/run/postgresql` bằng tài khoản hệ thống. Đổi bằng `PGHOST`, `DB_NAME` hoặc `DATABASE_URL`. Mẫu biến môi trường: `apps/virtual-lab/.env.example` (file `.env` thật nằm ngoài git).

## Triển khai lên Vercel

Giao diện tĩnh + một hàm serverless cho `/api`, database là Supabase (schema riêng `virtual_lab`, không đụng schema `public` của app khác).

1. **Tạo bảng một lần** (từ máy bạn, dùng `DIRECT_URL` trong `apps/virtual-lab/.env`):
   ```bash
   npm run db:setup:remote -w @edu/virtual-lab
   ```
2. **Vercel → Add New Project**, chọn repo, rồi đặt:
   - Root Directory: `apps/virtual-lab` (bật "Include source files outside of the Root Directory")
   - Framework Preset: **Other** (Build Command lấy từ `vercel.json`: `npm run build:vercel`)
3. **Environment Variables** (Production, Preview): `DATABASE_URL` (giá trị trong `.env`). `DIRECT_URL` chỉ dùng khi tạo bảng, không bắt buộc trên Vercel.
4. Deploy. `build:vercel` build giao diện, đóng gói API bằng esbuild và ghi `.vercel/output` (Build Output API v3).

Xem trước bản build Vercel ngay trên máy: `npm run build:vercel -w @edu/virtual-lab`.

Không dùng Vercel: `npm run build` rồi `DATABASE_URL=... NODE_ENV=production npm run start` (một tiến trình Node phục vụ cả `dist/` lẫn `/api`, cần chạy sau HTTPS).

Lưu ý khi chạy serverless: giới hạn số lần đăng nhập lưu trong bộ nhớ từng bản chạy nên chỉ hạn chế được phần nào. Cần chặn chặt hơn thì chuyển sang bảng DB hoặc Redis. Mặc định kết nối DB được mã hóa nhưng không xác minh CA; đặt `DB_SSL_CA` (PEM của Supabase) để xác minh chặt.

## Bảo mật

- Mật khẩu băm bcrypt (cost 12), tối thiểu 8 ký tự. Phiên là mã ngẫu nhiên trong cookie `httpOnly`, `SameSite=Lax`; trong DB chỉ lưu băm SHA-256 của mã.
- Yêu cầu thay đổi dữ liệu phải có header `x-vlab: 1` (chặn CSRF). Đăng nhập báo lỗi chung, không lộ email nào đã đăng ký.
- Học sinh tự xóa được dữ liệu học và xóa tài khoản (Tiến độ học → Tài khoản).

## Kiểm thử

`npm test -w @edu/virtual-lab`. Test API chạy với PostgreSQL thật trên database `virtual_lab_test` (tự tạo); không có PostgreSQL thì các test này tự bỏ qua.
