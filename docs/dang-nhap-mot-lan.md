# Đăng nhập một lần (SSO) giữa Cổng Đoàn và EduConnect

Đăng nhập ở một app thì vào app kia không phải đăng nhập lại. Đăng xuất ở một nơi thì cả hai cùng đăng xuất.

## Cách hoạt động

Mỗi app vẫn giữ phiên riêng (`doan_session`, `educonnect_session`). Thêm một cookie **cầu nối** `edu_sso`
(gói [`@edu/auth`](../packages/auth)) đặt ở domain cha `.sonhahub.cloud`, chỉ chứa id tài khoản dùng chung
(`public."User".id`), dấu vết mật khẩu, thời điểm cấp và hạn dùng, ký HMAC bằng `EDU_SSO_SECRET`.

- **Đăng nhập** ở app nào cũng đặt phiên riêng và `edu_sso`.
- **Vào app kia** khi chưa có phiên riêng: proxy chuyển qua `/api/sso/resume` (Đoàn) hoặc `/api/auth/sso` (EduConnect).
  Route này kiểm tra lại tài khoản trong DB như lúc đăng nhập (còn hoạt động, không bị khóa, đúng loại tài khoản)
  rồi mới cấp phiên riêng. Không nhận được thì đặt cookie `*_sso_skip` 1 giờ để không chuyển hướng lặp.
- **Đăng xuất** xóa `edu_sso`. Phiên có claim `sso` ở app kia hết hiệu lực ngay khi cookie này mất hoặc đổi sang tài khoản khác.
- **Đổi mật khẩu** làm cookie cũ không còn đổi được thành phiên (dấu vết mật khẩu không khớp).
- **Đăng xuất mọi nơi** của EduConnect (`tokensValidAfter`) chặn các cookie cầu nối cấp trước đó. Gia hạn cookie chỉ kéo dài hạn, không đổi thời điểm cấp.
- Hạn cookie 7 ngày, gia hạn theo nhịp phiên của Đoàn, trần 30 ngày kể từ lúc đăng nhập.

Hai app vẫn **độc lập**: không gọi HTTP sang nhau, chỉ dùng chung DB và `EDU_SSO_SECRET`. Không đặt `EDU_SSO_SECRET` thì SSO tắt.

## Không nằm trong SSO

Phụ huynh (OTP), tài khoản khách (GUEST) và tài khoản EXTERNAL (không thuộc Cổng Đoàn) hoặc tài khoản Đoàn không có hồ sơ EduConnect:
app không nhận được cookie thì chỉ bỏ qua, người dùng đăng nhập như cũ.

## Cấu hình

| Biến | Production | Local |
|---|---|---|
| `EDU_SSO_SECRET` | Chuỗi ngẫu nhiên ≥ 32 ký tự (`openssl rand -base64 48`), **giống nhau ở hai project Vercel** | tùy chọn |
| `SSO_COOKIE_DOMAIN` | `.sonhahub.cloud` | bỏ trống (cookie theo host, hai cổng localhost dùng chung) |

Hai app phải cùng domain gốc, ví dụ `doantruongthptsonha.sonhahub.cloud` (Cổng Đoàn) và `daotao.sonhahub.cloud` (EduConnect). Domain `*.vercel.app` không chia sẻ cookie được.
Đổi `EDU_SSO_SECRET` sẽ vô hiệu mọi cookie cầu nối hiện có (phiên riêng của từng app vẫn giữ nguyên).

## Giới hạn đã biết

Cổng Đoàn chưa vô hiệu JWT cũ khi đổi mật khẩu (đã ghi ở tài liệu khác); SSO không làm điều này tệ hơn nhưng cũng không sửa.
