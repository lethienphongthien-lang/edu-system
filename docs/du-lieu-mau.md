# Dữ liệu mẫu cho dashboard

Script [`apps/educonnect/scripts/demo-data.ts`](../apps/educonnect/scripts/demo-data.ts) thêm điểm, chuyên cần, thời khóa biểu, lịch thi, thư viện và thi đua **gắn vào lớp và học sinh thật** để dashboard có số liệu hiển thị. Xóa sạch được bằng một lệnh.

```bash
cd apps/educonnect
export DATABASE_URL="<DIRECT_URL, không dùng pooler>" DEMO_ALLOW_REMOTE=1   # DB không phải localhost mới cần DEMO_ALLOW_REMOTE
npx tsx scripts/demo-data.ts status             # đếm dòng mẫu đang có
npx tsx scripts/demo-data.ts seed               # chạy thử: thêm rồi HỦY, không ghi gì
npx tsx scripts/demo-data.ts seed  --apply      # ghi thật
npx tsx scripts/demo-data.ts clean              # chạy thử xóa
npx tsx scripts/demo-data.ts clean --apply      # XÓA SẠCH dữ liệu mẫu
```

## Gồm những gì
Lấy **2 lớp đầu mỗi khối** của năm học hiện tại và dùng giáo viên thật (tối đa 6) để phân công. Với các lớp đó:
8 môn mẫu (tên có đuôi `[Demo]`), phân công và thời khóa biểu (thêm một phiên bản TKB mẫu), điểm thường xuyên/giữa kỳ/cuối kỳ và điểm trung bình môn,
tiết điểm danh 28 ngày gần nhất có vắng và xếp loại nề nếp, bài đăng, điểm thi đua lớp (nhãn `[Demo] Tuần n`),
một kỳ thi sắp tới (`[Demo] Kiểm tra cuối học kỳ 1`, đã công bố nhưng **không xếp chỗ ngồi cho học sinh nào**) có giám thị, 8 đầu sách và 8 phiếu mượn (ghi chú `[DEMO]`).

## An toàn
- Mọi dòng tạo ra có `id` bắt đầu bằng `demo_`; `clean` chỉ xóa theo tiền tố đó. Không có `UPDATE` hay `DELETE` lên dòng thật, ngoại lệ duy nhất bên dưới.
- **Chỉ ghi schema `edu`.** Script tắt cơ chế đồng bộ (`app.syncing`) và kiểm tra bằng thống kê của chính transaction rằng không có dòng nào ở schema `public` (Cổng Đoàn) bị thêm/sửa/xóa; có thì hủy toàn bộ.
- Một transaction duy nhất: lỗi thì hoàn tác hết. `seed` từ chối chạy lại khi đã có dữ liệu mẫu.
- **Ngoại lệ:** học kỳ hiện tại được bật "khóa xem điểm" (`gradesHidden`) để học sinh và phụ huynh không thấy điểm mẫu. `clean` gỡ lại, chỉ khi do script này bật (`gradesHiddenBy = 'demo-data'`).
- Đã kiểm tra trên DB local: sau `seed` rồi `clean`, số dòng mọi bảng và checksum lớp, học kỳ, tài khoản giống hệt trước khi thêm.

## Cần biết
- Học sinh có thể thấy **tiết vắng mẫu** của mình (khu vực chuyên cần) vì không ẩn riêng được; điểm thì đã ẩn bằng khóa xem điểm.
- Trong lúc có dữ liệu mẫu, điểm thật nhập cho học kỳ này cũng bị ẩn với học sinh/phụ huynh cho đến khi `clean` hoặc quản trị bỏ khóa thủ công.
- Phiếu mượn mẫu gắn vào một số học sinh thật (ghi chú `[DEMO]`); đừng nhắc các em trả sách mẫu.
- Giáo viên thật được phân công và có lịch coi thi mẫu trong thời gian này.
