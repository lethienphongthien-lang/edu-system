export const products = [
  {
    id: "educonnect",
    name: "EduConnect",
    audience: "Giáo vụ và giáo viên",
    icon: "school",
    summary: "Quản lý học sinh, lớp học, thời khóa biểu, điểm và học liệu.",
    title: "EduConnect | Quản lý học sinh và lớp học",
    description: "Theo dõi hồ sơ học sinh, xếp lớp, thời khóa biểu, điểm và sổ đầu bài trên EduConnect thuộc Edu System.",
    alt: "Danh sách học sinh và lớp hiện tại trong EduConnect với dữ liệu trường THPT Minh An giả lập",
    screenshot: "educonnect.webp",
    detail: "Giáo vụ quản lý hồ sơ, xếp lớp theo năm học và tra cứu danh sách theo khối. Giáo viên dùng thời khóa biểu, sổ đầu bài và bảng điểm trong công việc hằng ngày.",
    highlights: [
      ["Danh bạ học sinh", "Tra cứu bằng tên hoặc mã học sinh, lọc theo lớp và khối."],
      ["Lớp học theo năm", "Giữ lịch sử xếp lớp qua từng năm học và cập nhật lớp hiện tại trong Danh bạ chung."],
      ["Công việc giảng dạy", "Theo dõi phân công, thời khóa biểu, điểm và học liệu ở cùng một ứng dụng."],
    ],
  },
  {
    id: "cong-doan",
    name: "Cổng Đoàn",
    audience: "Đoàn trường và bí thư chi đoàn",
    icon: "people",
    summary: "Quản lý chi đoàn, hoạt động, điểm danh và điểm rèn luyện.",
    title: "Cổng Đoàn | Quản lý chi đoàn và hoạt động học sinh",
    description: "Quản lý đoàn viên, lịch hoạt động, đăng ký, điểm danh và điểm rèn luyện của các chi đoàn trong Edu System.",
    alt: "Trang tổng quan Cổng Đoàn với số liệu chi đoàn và hoạt động từ dữ liệu minh họa",
    screenshot: "cong-doan.webp",
    detail: "Đoàn trường theo dõi chi đoàn, đăng ký và điểm danh hoạt động. Danh sách chi đoàn học sinh dựa trên xếp lớp, còn tình trạng đoàn viên và lịch sử hoạt động gắn với hồ sơ học sinh.",
    highlights: [
      ["Danh sách chi đoàn", "Đọc thông tin lớp hiện tại từ Danh bạ chung."],
      ["Hoạt động Đoàn", "Lập lịch, nhận đăng ký và ghi nhận điểm danh."],
      ["Rèn luyện và tình nguyện", "Theo dõi điểm tích lũy và số giờ tham gia hoạt động."],
    ],
  },
  {
    id: "thu-vien",
    name: "Thư viện",
    audience: "Thủ thư và bạn đọc",
    icon: "book",
    summary: "Biên mục, quản lý bản sao, mượn trả, đặt trước và kiểm kê.",
    title: "Thư viện Edu System | Phần mềm thư viện trường học",
    description: "Quản lý thư viện trường học với biên mục ISBN và DDC, mã vạch, mượn trả, đặt trước, kiểm kê và xuất báo cáo CSV.",
    alt: "Danh mục đầu sách trong Thư viện Edu System với tình trạng bản sao, kệ sách và bộ lọc tra cứu",
    screenshot: "thu-vien.webp",
    detail: "Thủ thư biên mục đầu sách, nhập kho và quét mã bản sao khi mượn trả. Nhà trường có thể liên thông bạn đọc bằng mã học sinh, hoặc triển khai Thư viện độc lập với tài khoản riêng.",
    highlights: [
      ["Biên mục và kho", "Lưu ISBN, ký hiệu phân loại DDC, vị trí kệ và mã vạch cho từng bản sao."],
      ["Lưu thông", "Trả từng cuốn, gia hạn theo quy chế, đặt trước và theo dõi sách quá hạn."],
      ["Kiểm kê", "Đối chiếu sách trên kệ và xuất CSV danh sách cần kiểm tra."],
    ],
  },
  {
    id: "dashboard",
    name: "Dashboard lãnh đạo",
    audience: "Ban giám hiệu",
    icon: "chart",
    summary: "Đọc số liệu học tập, chuyên cần, Đoàn và Thư viện từ nguồn dữ liệu chung.",
    title: "Dashboard lãnh đạo | Báo cáo quản trị trường học",
    description: "Dashboard cho ban giám hiệu xem số liệu lớp học, học tập, chuyên cần, hoạt động Đoàn và tình hình thư viện trong Edu System.",
    alt: "Dashboard lãnh đạo với các chỉ số học sinh, lớp học và biểu đồ tổng hợp từ DB demo",
    screenshot: "dashboard.webp",
    detail: "Ban giám hiệu có thể xem tổng quan theo năm học và mở các báo cáo chi tiết. Dashboard đọc nguồn số liệu đang dùng trong EduConnect, Cổng Đoàn và Thư viện.",
    highlights: [
      ["Tổng quan theo năm học", "Theo dõi lớp, học sinh và các chỉ số cần chú ý."],
      ["Đọc chung dữ liệu", "Tổng hợp hoạt động Đoàn và tình trạng mượn trả từ các ứng dụng nghiệp vụ."],
      ["Báo cáo chi tiết", "Đào sâu theo chủ đề và xuất CSV ở các báo cáo hỗ trợ."],
    ],
  },
];

export const deploymentModes = [
  {
    icon: "school",
    title: "Liên thông toàn trường",
    description: "Dành cho trường cần phối hợp giữa giáo vụ, Đoàn, Thư viện và ban giám hiệu.",
    bullets: [
      "Một Danh bạ học sinh và xếp lớp theo năm học.",
      "Cấp quyền theo vai trò trên từng ứng dụng.",
      "Dashboard đọc dữ liệu từ các nghiệp vụ đang vận hành.",
    ],
    href: "#trai-nghiem",
    link: "Xem cách các ứng dụng liên thông",
  },
  {
    icon: "book",
    title: "Chạy riêng Thư viện",
    description: "Dành cho trường bắt đầu từ biên mục, mượn trả và quản lý kho sách.",
    bullets: [
      "Cơ sở dữ liệu và tài khoản Thư viện riêng.",
      "Quản lý bạn đọc, mã vạch, đặt trước và kiểm kê.",
      "Xuất báo cáo và danh sách đối chiếu CSV.",
    ],
    href: "./thu-vien/",
    link: "Xem nghiệp vụ Thư viện",
  },
];

export const faq = [
  ["Edu System dành cho ai?", "Hệ thống dành cho nhà trường, với giao diện theo công việc của giáo vụ, giáo viên, Đoàn trường, thủ thư và ban giám hiệu."],
  ["Trường chỉ cần Thư viện thì có dùng được không?", "Có. Thư viện hỗ trợ triển khai độc lập trên PostgreSQL và dùng tài khoản do quản trị viên Thư viện cấp."],
  ["Cần đăng nhập riêng cho từng ứng dụng không?", "Khi triển khai liên thông, người dùng đăng nhập một lần bằng tài khoản Edu System. Mỗi ứng dụng kiểm tra quyền của tài khoản trước khi mở dữ liệu."],
  ["Hình ảnh trên trang lấy từ đâu?", "Ảnh chụp giao diện ứng dụng thật chạy với cơ sở dữ liệu demo. Tên trường, học sinh, sách và số liệu được tạo để minh họa."],
];
