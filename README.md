# edu-system

**Monorepo of the school's digital education systems.** One repository, one lockfile, shared tooling and shared code.
**Monorepo các hệ thống giáo dục số của nhà trường (THPT Sơn Hà).**

### Ứng dụng (`apps/`)

| Thư mục | Package | Mô tả |
|---|---|---|
| [apps/doan](apps/doan) | `@edu/doan` | Cổng thông tin và quản lý Đoàn: đoàn viên, hoạt động, điểm danh QR, thi đua, trò chơi tích điểm, báo cáo, trợ lý AI. Dữ liệu ở Postgres schema `public`. |
| [apps/dashboard](apps/dashboard) | `@edu/dashboard` | Tổng quan cho Hiệu trưởng và Hiệu phó: chuyên cần, học lực, hoạt động Đoàn. Chỉ đọc dữ liệu của hai schema, đăng nhập bằng SSO. |
| [apps/educonnect](apps/educonnect) | `@edu/educonnect` | Nền tảng quản lý nhà trường và học tập số: thời khóa biểu, lịch thi, bài học, bài kiểm tra, điểm, điểm danh, thư viện. Dữ liệu ở schema `edu`. |
| [apps/virtual-lab](apps/virtual-lab) | `@edu/virtual-lab` | Phòng thí nghiệm ảo Lý, Hóa, Sinh: học sinh chỉnh thông số, ghi số liệu và tự rút ra quy luật. Học qua mô phỏng trên trình duyệt (`npm run dev:virtual-lab`, cổng 3005). Có tài khoản học sinh, lưu tiến độ và lịch sử học trong PostgreSQL (xem [docs/virtual-lab.md](docs/virtual-lab.md)). |
| [apps/student-planner](apps/student-planner) | `student-planner` | Ứng dụng di động (React Native, Expo) cho học sinh, sinh viên: thời khóa biểu, deadline, lịch thi, điểm danh, Pomodoro, GPA. Dữ liệu lưu trên thiết bị. Không thuộc npm workspace; cài và chạy riêng trong thư mục của app. |

### Thư viện dùng chung (`packages/`)

| Thư mục | Package | Mô tả |
|---|---|---|
| [packages/auth](packages/auth) | `@edu/auth` | Cookie cầu nối đăng nhập một lần giữa các app ([docs/dang-nhap-mot-lan.md](docs/dang-nhap-mot-lan.md)). |
| [packages/utils](packages/utils) | `@edu/utils` | Hàm dùng chung (bỏ dấu tiếng Việt, tạo slug). |
| [packages/tsconfig](packages/tsconfig) | `@edu/tsconfig` | Cấu hình TypeScript dùng chung (`base.json`, `nextjs.json`). |

Công nghệ chung: Next.js 16 · React 19 · TypeScript · PostgreSQL + Prisma 6 · Tailwind CSS 4 · Vercel.

## Cấu trúc

```
edu-system/
├── apps/
│   ├── doan/              ứng dụng Next.js (chỉ có code)
│   ├── learn/             SaaS học và thi thử nhiều môn (Next.js, xem apps/learn/README.md)
│   └── educonnect/        ứng dụng Next.js (chỉ có code)
├── packages/              code dùng chung, import dạng @edu/<tên>
├── docs/
│   ├── doan/              tài liệu của từng app
│   └── educonnect/
├── .github/workflows/     toàn bộ CI/CD, mỗi app một file, chỉ chạy khi file liên quan đổi
├── docker-compose.yml     PostgreSQL + MinIO cho máy local
├── Makefile               lệnh tắt (make help)
├── turbo.json             pipeline build, typecheck, lint, test
└── package.json           npm workspaces + lệnh ở gốc
```

## Bắt đầu

Cần Node 22 trở lên và npm 11.

```bash
npm install                      # một lần ở gốc, cài cho mọi workspace
cp apps/doan/.env.example apps/doan/.env                  # rồi điền giá trị thật
cp apps/educonnect/.env.example apps/educonnect/.env

npm run dev:doan                 # http://localhost:3000
npm run dev:educonnect -- -p 3001   # đổi cổng nếu chạy cùng lúc với Doan

npm run typecheck                # mọi workspace, có cache của Turborepo
npm test
npm run build
```

Chạy một script trong một workspace: `npm run <script> -w @edu/doan`. Xem thêm `make help`.
Mỗi app có `.env` riêng (xem `.env.example` của app đó). File `.env` không được commit.

Đăng nhập một lần giữa hai app: [docs/dang-nhap-mot-lan.md](docs/dang-nhap-mot-lan.md).
Hướng dẫn chi tiết từng app: [apps/doan/README.md](apps/doan/README.md) · [apps/educonnect/README.md](apps/educonnect/README.md).
Tài liệu vận hành, kiến trúc, bảo mật: thư mục [docs/](docs).

## Triển khai (Vercel)

Mỗi app là một project Vercel riêng, đặt **Root Directory** như sau và bật
"Include source files outside of the Root Directory":

| App | Root Directory |
|---|---|
| Doan | `apps/doan` |
| EduConnect | `apps/educonnect` |
| Dashboard | `apps/dashboard` |

## Quy ước

- **Code dùng chung đặt trong `packages/`**, không sao chép giữa hai app. Package export thẳng mã TypeScript;
  app dùng package phải khai báo trong `transpilePackages` ở `next.config.ts`.
- **Một database, hai Postgres schema.** Doan sở hữu `public`, EduConnect sở hữu `edu`. EduConnect sinh schema Prisma
  từ `apps/doan/prisma/schema.prisma` (`npm run db:schema -w @edu/educonnect`), nên bảng dùng chung chỉ có một nguồn.
  Xem [docs/educonnect/db-dung-chung.md](docs/educonnect/db-dung-chung.md).
- **Mỗi app có Prisma client riêng** (`install-strategy=nested` trong `.npmrc`), để hai client không ghi đè nhau.
- Workflow đặt tên theo app (`doan-*`, `educonnect-*`). Dependabot chỉ gộp bản nhỏ/vá; bản major nâng thủ công.

## Giấy phép

[MIT](LICENSE)
