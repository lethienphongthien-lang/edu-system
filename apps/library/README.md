# Thư viện

Ứng dụng quản lý biên mục, bản sao, bạn đọc, mượn trả, đặt trước và kiểm kê. Thư viện quản lý nghiệp vụ trong schema `library`.

## Chạy độc lập

1. Tạo một PostgreSQL database và cung cấp `DATABASE_URL` cho ứng dụng.
2. Chạy `npm run db:install -w @edu/library`.
3. Cấp mật khẩu qua biến môi trường `LIBRARY_ACCOUNT_PASSWORD` rồi chạy `npm run account:create -w @edu/library -- <tên-đăng-nhập> <họ tên>`.
4. Chạy `npm run dev:library -- --port 3003` và mở `/login` để đăng nhập.

Quản trị viên có thể cấp tài khoản Thủ thư và Bạn đọc trong mục Quy chế.

## Chạy cùng Edu System trên máy local

Cả bốn app dùng chung PostgreSQL. Thư viện đọc học sinh và lớp hiện tại qua Danh bạ. Bạn đọc liên kết bằng `studentId`, phiếu mượn theo thẻ bạn đọc. Dashboard đọc dữ liệu mượn trả trực tiếp từ schema `library`.

Sau khi sao lưu DB local đã có Danh bạ, chạy `psql -X -d <database-local> -f apps/library/prisma/migrate-local.sql` từ thư mục gốc. Migration chuyển kho và lịch sử mượn trả sang schema mới trong một giao dịch. Hồ sơ học sinh, thông báo và nhắc trả của EduConnect đọc qua các view tương thích.

Cấu hình `LIBRARY_URL` cho EduConnect và Dashboard. Cấu hình cùng `EDU_SSO_SECRET` cho bốn app và dùng cùng hostname khi chạy trên localhost. Khi triển khai trên các tên miền con, cấu hình `SSO_COOKIE_DOMAIN` theo tên miền cha. Tài khoản liên thông đăng nhập ở trang `/login` của Thư viện bằng tài khoản Edu System và được kiểm tra quyền tại từng app.

## Phân quyền

Admin Thư viện mở **Phân quyền** trong menu avatar để chọn vai trò cho từng tài khoản (lưu ngay). Khi dùng chung tài khoản, vai trò Thư viện lưu riêng ở `library."AccountRole"` (ghi đè vai trò mặc định theo hồ sơ; quản trị tối cao luôn là Admin). DB đã migrate trước đây chạy `psql -X -d <database> -f apps/library/prisma/account-role.sql` một lần.
