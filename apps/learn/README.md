# Edu Learn (`@edu/learn`)

Edu Learn cho giáo viên soạn học liệu, quản lý lớp, chấm bài viết và tổ chức thi thử. Học sinh vào lớp bằng tài khoản hoặc mã QR.

## Chạy và nâng cấp

```bash
npm run db:setup -w @edu/learn
npm run dev:learn
npm run build -w @edu/learn
npm test -w @edu/learn
RUN_LEARN_DATABASE_TESTS=1 npm test -w @edu/learn
```

Trang phát triển chạy tại `http://localhost:3010`. Chạy `db:setup` trước khi mở bản mới, kể cả khi đã có schema `learn`. Script có thể chạy lại và giữ dữ liệu lớp, môn học và điểm đã lưu.

Local mặc định dùng socket PostgreSQL và database `virtual_lab`. App Phòng thí nghiệm ảo dùng schema `virtual_lab`, còn Edu Learn dùng schema `learn`. Production đọc `DATABASE_URL` để truy cập app và ưu tiên `DIRECT_URL` khi cập nhật schema. Cung cấp biến môi trường kết nối khi chạy `db:setup` ngoài cấu hình mặc định. Các test tích hợp nên chạy trên database riêng. Tài khoản thử dùng địa chỉ `*@example.invalid`.

## Luồng sử dụng

- **Giáo viên** tạo môn từ mẫu Tiếng Anh, Toán, Ngữ văn, Địa lý hoặc Lịch sử. Trong môn đã có, mở **Thư viện học liệu** để nhập từng mô-đun. Học liệu nhập vào đang ẩn và có thể bật trong phần thông tin mô-đun.
- **Học sinh** tìm mô-đun, làm bài trắc nghiệm, ôn flashcard, luyện nói hoặc nộp bài viết. Kết quả trắc nghiệm và bài thi mới có đáp án để xem lại. Tiến độ flashcard và bản nháp viết lưu theo trình duyệt. Bản ghi nói có thể tải về thiết bị.
- **Thi thử** lưu cấu trúc đề tại thời điểm bắt đầu. Đáp án được lưu trên máy chủ trong thời gian làm bài. Khi hết hạn, hệ thống chấm các đáp án đã nhận. Nếu học sinh đã đóng trình duyệt, lượt thi hết hạn được xử lý khi mở lại phòng thi, trang kết quả hoặc bảng điểm lớp.
- **Bài nộp** của lớp có bộ lọc chờ chấm và đã chấm. Giáo viên nhập điểm và nhận xét để học sinh xem lại. **Bảng điểm** hỗ trợ lọc tiến độ và tải CSV toàn lớp.

## Gói dịch vụ và payOS

Giới hạn và giá khai báo tại `src/lib/plans.ts`. Gói miễn phí hỗ trợ một môn, một lớp và 30 học sinh. Gói Pro hỗ trợ 20 môn, 20 lớp và 1.000 học sinh.

Cấu hình `PAYOS_CLIENT_ID`, `PAYOS_API_KEY` và `PAYOS_CHECKSUM_KEY` theo `.env.example`. Đặt webhook của kênh thanh toán tại `https://<domain>/api/payos/webhook`. Trang `/thanh-toan/ket-qua` kiểm tra trạng thái thanh toán trước khi gia hạn gói.

## Thêm môn mẫu

Tạo `src/content/<mon>.ts` với kiểu `Subject`, rồi đăng ký trong `src/lib/templates.ts`.
