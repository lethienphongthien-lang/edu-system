# Trang giới thiệu EduFactory

Trang tĩnh tiếng Việt giới thiệu EduConnect, Cổng Đoàn, Thư viện và Dashboard lãnh đạo. Nội dung từng ứng dụng nằm trong `content.mjs`. Ảnh trong `public/assets` được chụp từ PostgreSQL demo với dữ liệu giả lập.

## Build và xem trước

Từ thư mục gốc của repo, chạy:

```sh
node site/build.mjs
python3 -m http.server 4310 --bind 127.0.0.1 --directory site/dist
```

Mở `http://localhost:4310`. Địa chỉ mặc định là `https://edufactory.sonhahub.cloud/` (tệp `public/CNAME`). Đặt `SITE_URL` và `REPOSITORY_URL` nếu đổi địa chỉ xuất bản hoặc repo tiếp nhận yêu cầu demo. Build tạo HTML, sitemap và metadata chia sẻ với URL đầy đủ cho từng trang. Thư mục `dist` là đầu ra của nhánh `gh-pages`.

Trang chính là trang giới thiệu dài theo từng ứng dụng, có ảnh demo, so sánh, câu hỏi thường gặp và mục liên hệ của nhóm.

Trang `/anh-demo/` tập hợp ảnh nghiệp vụ chụp từ bốn ứng dụng. Trang `/so-sanh/` mô tả Danh bạ dùng chung và dẫn nguồn đối chiếu. Trang `/cong-doan/cong-khai/` giới thiệu giao diện dành cho khách của Cổng Đoàn. Dữ liệu bài viết, lịch công tác và lịch tình nguyện để chụp các trang công khai nằm trong `demo/showcase.sql`.

## Tạo cơ sở dữ liệu demo

Sử dụng PostgreSQL local tại socket `/var/run/postgresql`, cổng 5432, với quyền tạo database. Đặt `EDU_MARKETING_DEMO_PASSWORD` trong môi trường trước khi chạy lệnh.

```sh
bash site/demo/prepare.sh edu_directory_local_marketing_demo_20261206
```

Lệnh tạo một DB trống mới. Tài khoản demo là `demo-quan-tri`. Trỏ cả bốn app local vào DB demo và cấu hình cùng địa chỉ SSO local như khi liên thông. DB demo dùng để chạy ứng dụng và chụp ảnh. GitHub Pages phục vụ HTML, CSS và ảnh.
