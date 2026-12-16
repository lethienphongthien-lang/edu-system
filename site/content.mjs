export const products = [
  {
    id: "educonnect",
    name: "EduConnect",
    audience: "Giáo vụ và giáo viên",
    icon: "school",
    summary: "Quản lý học sinh, lớp học, thời khóa biểu, điểm và học liệu.",
    title: "EduConnect | Quản lý học sinh và lớp học",
    description: "Theo dõi hồ sơ học sinh, xếp lớp, thời khóa biểu, điểm và sổ đầu bài trên EduConnect thuộc EduFactory.",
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
    summary: "Quản lý chi đoàn, hoạt động và điểm rèn luyện. Công bố tin tức và lịch Đoàn trường.",
    title: "Cổng Đoàn | Quản lý chi đoàn và hoạt động học sinh",
    description: "Cổng Đoàn của EduFactory quản lý chi đoàn và điểm rèn luyện, đồng thời công bố tin tức, lịch công tác và lịch tình nguyện.",
    alt: "Trang tổng quan Cổng Đoàn với số liệu chi đoàn và hoạt động từ dữ liệu minh họa",
    screenshot: "cong-doan.webp",
    detail: "Đoàn trường theo dõi chi đoàn, đăng ký và điểm danh hoạt động. Danh sách chi đoàn học sinh dựa trên xếp lớp, còn tình trạng đoàn viên và lịch sử hoạt động gắn với hồ sơ học sinh.",
    highlights: [
      ["Danh sách chi đoàn", "Đọc thông tin lớp hiện tại từ Danh bạ chung."],
      ["Hoạt động Đoàn", "Lập lịch, nhận đăng ký và ghi nhận điểm danh."],
      ["Rèn luyện và tình nguyện", "Theo dõi điểm tích lũy và số giờ tham gia hoạt động."],
      ["Thông tin công khai", "Học sinh và phụ huynh xem tin tức, thông báo, lịch công tác và lịch tình nguyện đã công bố."],
    ],
  },
  {
    id: "thu-vien",
    name: "Thư viện",
    audience: "Thủ thư và bạn đọc",
    icon: "book",
    summary: "Biên mục, quản lý bản sao, mượn trả, đặt trước và kiểm kê.",
    title: "Thư viện EduFactory | Phần mềm thư viện trường học",
    description: "Quản lý thư viện trường học với biên mục ISBN và DDC, mã vạch, mượn trả, đặt trước, kiểm kê và xuất báo cáo CSV.",
    alt: "Danh mục đầu sách trong Thư viện EduFactory với tình trạng bản sao, kệ sách và bộ lọc tra cứu",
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
    description: "Dashboard cho ban giám hiệu xem số liệu lớp học, học tập, chuyên cần, hoạt động Đoàn và tình hình thư viện trong EduFactory.",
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
    title: "Trọn bộ EduFactory",
    description: "Dành cho trường muốn số hóa toàn bộ các mảng công việc trên một nền tảng thống nhất.",
    bullets: [
      "Cả bốn ứng dụng dùng chung Danh bạ học sinh và xếp lớp theo năm học.",
      "Một lần đăng nhập, cấp quyền theo vai trò trên từng ứng dụng.",
      "Dashboard đọc dữ liệu từ các nghiệp vụ đang vận hành.",
    ],
    href: "./he-sinh-thai/#lien-thong",
    link: "Xem cách các ứng dụng liên thông",
  },
  {
    icon: "book",
    title: "Chạy riêng từng ứng dụng",
    description: "Dành cho trường chỉ cần một mảng công việc: mỗi ứng dụng hoạt động độc lập, có thể bổ sung thêm ứng dụng khác sau.",
    bullets: [
      "EduConnect, Cổng Đoàn, Thư viện và Dashboard đều có thể triển khai riêng.",
      "Mỗi ứng dụng có cơ sở dữ liệu và tài khoản quản trị riêng khi chạy độc lập.",
      "Khi cần mở rộng, nối thêm ứng dụng vào Danh bạ chung mà không phải nhập lại dữ liệu.",
    ],
    href: "./he-sinh-thai/#mo-hinh",
    link: "Xem từng ứng dụng",
  },
];

// Giá tham khảo theo năm cho một trường, tính bằng VND.
export const applicationPrices = {
  "educonnect/": 600_000,
  "dashboard/": 350_000,
  "cong-doan/": 300_000,
  "thu-vien/": 300_000,
  "student-planner/": 150_000,
  "virtual-lab/": 450_000,
};

const coreApplications = ["educonnect/", "dashboard/"];
const schoolApplications = [...coreApplications, "cong-doan/", "thu-vien/"];

export const pricingPlans = [
  {
    name: "Gói Cơ bản",
    description: "Giáo vụ và ban giám hiệu",
    icon: "school",
    tone: "green",
    applications: coreApplications,
    price: 800_000,
  },
  {
    name: "Gói Toàn diện",
    description: "Bốn ứng dụng quản lý liên thông",
    icon: "layers",
    tone: "blue",
    applications: schoolApplications,
    price: 1_300_000,
    featured: true,
  },
  {
    name: "Gói Nâng cao",
    description: "Quản lý trường và học qua mô phỏng",
    icon: "rocket",
    tone: "purple",
    applications: [...schoolApplications, "virtual-lab/"],
    price: 1_650_000,
  },
];

export const faq = [
  ["EduFactory dành cho ai?", "Hệ thống dành cho nhà trường, với giao diện theo công việc của giáo vụ, giáo viên, Đoàn trường, thủ thư và ban giám hiệu."],
  ["Trường chỉ cần một ứng dụng thì có dùng được không?", "Có. EduFactory cung cấp theo từng ứng dụng hoặc trọn bộ. Thư viện, chẳng hạn, có thể chạy độc lập trên PostgreSQL với tài khoản do quản trị viên cấp, sau này nối thêm ứng dụng khác khi cần."],
  ["Cần đăng nhập riêng cho từng ứng dụng không?", "Khi triển khai liên thông, người dùng đăng nhập một lần bằng tài khoản EduFactory. Mỗi ứng dụng kiểm tra quyền của tài khoản trước khi mở dữ liệu."],
  ["Hình ảnh trên trang lấy từ đâu?", "Ảnh chụp giao diện ứng dụng thật chạy với cơ sở dữ liệu demo. Tên trường, học sinh, sách và số liệu được tạo để minh họa."],
];

export const gallery = {
  edulearn: [
    { file: "edulearn-trang-chu.webp", title: "Trang chủ EduLearn", caption: "Giáo viên và học sinh chọn lối vào riêng. Thư viện giới thiệu các môn mẫu có thể dùng để bắt đầu một lớp học." },
    { file: "edulearn-hoc-lieu.webp", title: "Quản lý học liệu môn Tiếng Anh VSTEP", caption: "Giáo viên xem các mô-đun nghe, đọc, nói, viết và từ vựng, thêm học liệu hoặc mở phần cài đặt thang điểm." },
    { file: "edulearn-hoc-sinh.webp", title: "Góc học tập của học sinh", caption: "Học sinh tìm bài theo chủ đề, lọc loại nội dung và theo dõi số bài đã nộp trong lớp." },
    { file: "edulearn-thi-thu.webp", title: "Phòng thi thử VSTEP", caption: "Trước khi bắt đầu, học sinh xem thời lượng 100 phút và số câu của từng phần nghe, đọc." },
    { file: "edulearn-lam-bai-nghe.webp", title: "Học sinh làm phần nghe VSTEP", caption: "Học sinh nghe đề, chọn đáp án và kiểm tra trạng thái lưu. Đồng hồ phía trên cho biết thời gian làm bài còn lại." },
    { file: "edulearn-lam-bai-doc.webp", title: "Học sinh làm phần đọc VSTEP", caption: "Đoạn văn và các câu hỏi nằm cạnh nhau. Học sinh có thể đánh dấu câu cần xem lại trước khi nộp bài." },
  ],
  educonnect: [
    { file: "educonnect.webp", title: "Danh sách học sinh", caption: "Giáo vụ tra cứu theo mã học sinh, lọc theo lớp và kiểm tra trạng thái hồ sơ." },
    { file: "educonnect-thoi-khoa-bieu.webp", title: "Thời khóa biểu theo lớp", caption: "Xem các tiết học, môn học, phòng và giáo viên phụ trách trong tuần của lớp 10A1." },
    { file: "educonnect-so-dau-bai.webp", title: "Sổ đầu bài", caption: "Theo dõi sĩ số lớp và tiến độ ghi sổ đầu bài theo tuần." },
  ],
  "cong-doan": [
    { file: "cong-doan.webp", title: "Tổng quan Đoàn trường", caption: "Xem cơ cấu học sinh, đoàn viên và mức tham gia theo khối từ dữ liệu của trường demo." },
    { file: "cong-doan-danh-sach.webp", title: "Danh sách đoàn viên và thanh niên", caption: "Phân biệt tình trạng vào Đoàn với chi đoàn hiện tại của học sinh." },
    { file: "cong-doan-thi-dua.webp", title: "Thi đua chi đoàn", caption: "Theo dõi điểm và thứ hạng chi đoàn theo kỳ đánh giá." },
  ],
  "thu-vien": [
    { file: "thu-vien.webp", title: "Danh mục đầu sách", caption: "Tra cứu nhan đề, xem vị trí kệ và tình trạng bản sao trước khi cho mượn." },
    { file: "thu-vien-phieu-muon.webp", title: "Phiếu mượn quá hạn", caption: "Lọc phiếu quá hạn, tra mã bạn đọc và xem hạn trả của từng phiếu." },
    { file: "thu-vien-kiem-ke.webp", title: "Kiểm kê theo mã vạch", caption: "Đối chiếu bản sao theo đợt kiểm kê, theo dõi số đã quét và tải danh sách cần kiểm tra." },
  ],
  dashboard: [
    { file: "dashboard.webp", title: "Tổng quan ban giám hiệu", caption: "Đọc chung chỉ số lớp học, học tập, hoạt động Đoàn và tình hình thư viện." },
    { file: "dashboard-chuyen-can.webp", title: "Báo cáo chuyên cần", caption: "Xem biến động số học sinh vắng, theo dõi lý do vắng và lọc theo khối." },
    { file: "dashboard-thu-vien.webp", title: "Báo cáo mượn trả", caption: "Theo dõi bản sao, phiếu quá hạn và nhu cầu mượn sách theo tháng." },
  ],
};

export const publicPortal = [
  {
    file: "cong-doan-public-trang-chu.webp",
    title: "Trang chủ Đoàn trường",
    caption: "Tin nổi bật, thông báo và kế hoạch hiển thị ngay trên trang chủ của trường.",
  },
  {
    file: "cong-doan-public-thong-bao.webp",
    title: "Thông báo",
    caption: "Học sinh và phụ huynh tra cứu thông báo đã đăng, từ lịch sinh hoạt đến các đợt đăng ký.",
  },
  {
    file: "cong-doan-public-lich-cong-tac.webp",
    title: "Lịch công tác",
    caption: "Xem công việc đã công bố theo tuần, cùng thời gian, đơn vị phụ trách và địa điểm.",
  },
  {
    file: "cong-doan-public-tinh-nguyen.webp",
    title: "Lịch tình nguyện",
    caption: "Xem hoạt động đã duyệt của từng chi đoàn, kèm thời gian, địa điểm và số giờ tình nguyện.",
  },
];

export const productWorkflows = {
  educonnect: {
    title: "Từ xếp lớp đến sổ đầu bài",
    steps: [
      ["Xếp lớp", "Giáo vụ ghi nhận lớp của học sinh theo từng năm học."],
      ["Lập thời khóa biểu", "Gắn môn, tiết, phòng và giáo viên với lớp."],
      ["Ghi nhận tiết học", "Giáo viên nhập nội dung, chuyên cần và nhận xét vào sổ đầu bài để nhà trường theo dõi."],
    ],
  },
  "cong-doan": {
    title: "Từ danh sách lớp đến hoạt động Đoàn",
    steps: [
      ["Lấy danh sách chi đoàn", "Đọc lớp hiện tại của học sinh từ Danh bạ khi các ứng dụng chạy liên thông."],
      ["Ghi tình trạng đoàn viên", "Theo dõi học sinh đã vào Đoàn, lịch sử hoạt động và điểm rèn luyện theo hồ sơ."],
      ["Theo dõi thi đua", "Xem thứ hạng chi đoàn theo kỳ đánh giá và số liệu trên Dashboard lãnh đạo."],
    ],
  },
  "thu-vien": {
    title: "Từ bản sao trên kệ đến báo cáo",
    steps: [
      ["Nhập kho", "Gắn ISBN, ký hiệu phân loại, vị trí kệ và mã vạch bản sao trong danh mục."],
      ["Mượn, trả và gia hạn", "Tra thẻ, ghi hạn trả và xử lý từng bản sao trong phiếu."],
      ["Kiểm kê và đối chiếu", "Quét bản sao theo đợt, lọc phiếu quá hạn và xuất danh sách CSV."],
    ],
  },
  dashboard: {
    title: "Từ số tổng hợp đến báo cáo chi tiết",
    steps: [
      ["Chọn kỳ xem", "Lọc tổng quan theo năm học, học kỳ, khối hoặc khoảng thời gian khi báo cáo hỗ trợ."],
      ["Đọc từ nghiệp vụ", "Tổng hợp dữ liệu học tập, chuyên cần, hoạt động Đoàn và mượn trả đã phát sinh."],
      ["Mở báo cáo", "Xem theo chủ đề để phát hiện lớp, học sinh hoặc phiếu cần theo dõi."],
    ],
  },
};

export const differences = [
  {
    icon: "school",
    title: "Xếp lớp là dữ liệu chung",
    description: "EduConnect ghi xếp lớp theo năm học. Cổng Đoàn dùng lớp hiện tại để xác định chi đoàn, Thư viện dùng mã học sinh để tra bạn đọc. Khi học sinh chuyển lớp, lịch sử hoạt động Đoàn và phiếu mượn giữ liên kết với hồ sơ đó.",
    proof: "Xem cách các ứng dụng dùng chung dữ liệu",
    href: "./he-sinh-thai/#lien-thong",
  },
  {
    icon: "chart",
    title: "Báo cáo đi theo nghiệp vụ",
    description: "Tiết vắng được ghi ở sổ đầu bài sẽ được tổng hợp trong báo cáo chuyên cần. Dashboard đọc số phiếu đang mở từ kho Thư viện, cùng nơi thủ thư thực hiện mượn và trả.",
    proof: "Xem ảnh báo cáo từ DB demo",
    href: "./anh-demo/#anh-dashboard",
  },
  {
    icon: "shield",
    title: "Một phiên đăng nhập, quyền theo công việc",
    description: "Khi liên thông, tài khoản EduFactory dùng cho các app mà người dùng được cấp quyền. Vai trò thủ thư, giáo viên và ban giám hiệu được kiểm tra ở từng app.",
    proof: "Xem các cách triển khai",
    href: "#trien-khai",
  },
  {
    icon: "book",
    title: "Có thể bắt đầu từ riêng Thư viện",
    description: "Trường có thể triển khai kho sách, bạn đọc và mượn trả trên một cơ sở dữ liệu riêng. Khi triển khai liên thông, thẻ học sinh đọc từ Danh bạ và Dashboard dùng dữ liệu mượn trả để lập báo cáo.",
    proof: "Xem nghiệp vụ Thư viện",
    href: "./thu-vien/",
  },
];

export const comparisons = [
  {
    name: "vnEdu của VNPT",
    focus: "Hệ sinh thái quản trị nhà trường, sổ liên lạc điện tử, học và thi trực tuyến.",
    fit: "EduFactory cho thấy luồng xếp lớp dùng chung giữa giáo vụ, chi đoàn và thẻ bạn đọc. Ban giám hiệu có báo cáo theo dữ liệu của các nghiệp vụ đó.",
    sourceName: "Giới thiệu hệ sinh thái vnEdu",
    source: "https://khanhhoa.vnpt.com.vn/tin-tuc-su-kien/202606/vnpt-trien-khai-thi-diem-giai-phap-truong-hoc-khong-giay-to-muc-co-ban-tai-khanh-hoa-ab91cea/",
  },
  {
    name: "Moodle LMS",
    focus: "Tổ chức khóa học, bài tập, bài kiểm tra, sổ điểm và tiến độ hoàn thành hoạt động.",
    fit: "EduConnect đặt điểm và chuyên cần trong cùng ngữ cảnh lớp học. Khi cần theo dõi học sinh ở các bộ phận khác, Danh bạ lớp được Cổng Đoàn và Thư viện dùng chung.",
    sourceName: "Theo dõi tiến độ học tập trong Moodle",
    source: "https://docs.moodle.org/405/en/Tracking_progress",
  },
  {
    name: "Koha",
    focus: "Nghiệp vụ thư viện như catalog, bản sao và lưu thông theo mã vạch.",
    fit: "Thư viện EduFactory hỗ trợ biên mục và mượn trả, với thêm lựa chọn liên thông bạn đọc từ Danh bạ lớp và báo cáo số phiếu đang mở cho ban giám hiệu.",
    sourceName: "Tài liệu nghiệp vụ của Koha",
    source: "https://koha-community.org/manual/latest/en/html/cataloging.html",
  },
];

export const problems = [
  ["Mỗi bộ phận một danh sách", "Giáo vụ, Đoàn trường và thủ thư mỗi nơi giữ một bảng tính học sinh. Đầu năm xếp lớp lại là phải sửa cả ba nơi."],
  ["Chuyển lớp làm lệch dữ liệu", "Học sinh chuyển từ 10A1 sang 10A2 nhưng chi đoàn, thẻ bạn đọc và báo cáo vẫn ghi lớp cũ."],
  ["Báo cáo làm bằng tay", "Ban giám hiệu chờ từng bộ phận gửi số liệu rồi mới tổng hợp được chuyên cần, hoạt động Đoàn và tình hình thư viện."],
  ["Nhiều tài khoản, khó phân quyền", "Mỗi phần mềm một mật khẩu, khó biết ai được xem dữ liệu nào và ai đã sửa gì."],
];

export const solutionSteps = [
  ["Một Danh bạ học sinh", "Hồ sơ và xếp lớp theo năm học được giữ ở một nơi duy nhất."],
  ["Bốn ứng dụng theo nghiệp vụ", "EduConnect, Cổng Đoàn, Thư viện và Dashboard đọc chung hồ sơ đó."],
  ["Một lần đăng nhập", "Tài khoản EduFactory mở các ứng dụng được cấp quyền theo vai trò."],
  ["Báo cáo từ dữ liệu thật", "Ban giám hiệu xem số liệu sinh ra từ chính nghiệp vụ hằng ngày."],
];

export const audiences = [
  { tag: "Giáo vụ và giáo viên", title: "Quản lý hồ sơ, lớp học, điểm và sổ đầu bài", need: "Xếp lớp mỗi năm, lập thời khóa biểu và ghi sổ đầu bài mà không phải nhập lại danh sách học sinh.",
    help: "EduConnect lưu xếp lớp theo năm học, thời khóa biểu, điểm và học liệu; thay đổi lớp được các ứng dụng khác đọc ngay.", href: "educonnect/", link: "Xem EduConnect" },
  { tag: "Đoàn trường", title: "Quản lý chi đoàn, hoạt động và điểm rèn luyện", need: "Có danh sách chi đoàn đúng với lớp hiện tại, ghi nhận đăng ký, điểm danh và công bố thông tin cho học sinh.",
    help: "Cổng Đoàn đọc lớp từ Danh bạ, theo dõi điểm rèn luyện, giờ tình nguyện và có trang công khai cho học sinh, phụ huynh.", href: "cong-doan/", link: "Xem Cổng Đoàn" },
  { tag: "Thủ thư", title: "Biên mục, mượn trả, đặt trước và kiểm kê", need: "Quản lý kho sách theo mã vạch, xử lý mượn trả nhanh và biết sách nào quá hạn.",
    help: "Thư viện lưu ISBN, ký hiệu DDC, vị trí kệ; bạn đọc liên thông bằng mã học sinh hoặc chạy độc lập với tài khoản riêng.", href: "thu-vien/", link: "Xem Thư viện" },
  { tag: "Ban giám hiệu", title: "Theo dõi lớp học, chuyên cần, Đoàn và thư viện", need: "Có bức tranh toàn trường theo năm học mà không phải chờ từng bộ phận tổng hợp.",
    help: "Dashboard lãnh đạo đọc dữ liệu từ các nghiệp vụ đang vận hành và cho xuất CSV ở các báo cáo hỗ trợ.", href: "dashboard/", link: "Xem Dashboard" },
  { tag: "Giáo viên bộ môn", title: "Lịch dạy, điểm danh, sổ điểm và giáo án trên điện thoại", need: "Có một sổ tay riêng để ghi buổi dạy, điểm danh, nhập điểm và tìm lại giáo án nhanh khi lên lớp, không phụ thuộc vào hệ thống của trường.",
    help: "Chế độ giáo viên của Planner có lịch dạy, sổ dạy học, sổ điểm, giáo án theo khối và môn, lịch công tác, sao lưu ra tệp. Dữ liệu lưu ngay trên máy của giáo viên.", href: "student-planner/", link: "Xem Planner" },
  { tag: "Học sinh", title: "Quản lý việc học hằng ngày ngay trên điện thoại", need: "Biết hôm nay học tiết nào, bài tập nào sắp đến hạn, khi nào thi và điểm số đang ở mức nào mà không phải ghi nhớ rải rác.",
    help: "Planner gom thời khóa biểu, bài tập, lịch thi, điểm theo hệ số 1, 2, 3 và Pomodoro vào một ứng dụng, đồng thời lưu lại toàn bộ quá trình học của học sinh qua từng học kỳ. Cài được như app, dữ liệu lưu ngay trên máy của học sinh.", href: "student-planner/", link: "Xem Planner" },
];

export const team = [
  { name: "Nguyễn Tuấn Kiệt", initials: "NK", role: "Thành viên nhóm" },
  { name: "Đỗ Toàn Tâm", initials: "ĐT", role: "Thành viên nhóm" },
];
export const contactEmail = "kietgon27@gmail.com";

export const moreFaq = [
  ["Trường nên chọn trọn bộ hay từng ứng dụng?", "Trường cần phối hợp nhiều bộ phận nên chọn trọn bộ để dùng chung dữ liệu. Trường chỉ cần một mảng công việc có thể bắt đầu từ một ứng dụng rồi mở rộng sau. Nhóm sẽ tư vấn theo quy trình thực tế của trường."],
  ["Dữ liệu học sinh được lưu ở đâu?", "Ứng dụng dùng cơ sở dữ liệu PostgreSQL do nhà trường hoặc đơn vị triển khai quản lý. Trang giới thiệu này chỉ chứa dữ liệu giả lập."],
  ["Làm sao để xem demo hoặc triển khai thử?", "Gửi email cho nhóm hoặc tạo yêu cầu trên GitHub. Nhóm sẽ trao đổi về quy trình của trường và các ứng dụng phù hợp."],
];

export const eduLearn = {
  name: "EduLearn",
  route: "edulearn/",
  subtitle: "Học và thi thử trực tuyến",
  proPrices: { 1: 99_000, 3: 270_000, 12: 200_000 },
  description: "Với EduLearn, giáo viên soạn học liệu, chấm bài viết và tổ chức thi thử. Học sinh vào lớp bằng mã QR, luyện tập theo môn và xem lại kết quả.",
  features: [
    ["Soạn học liệu theo môn", "Giáo viên có thể bắt đầu từ môn mẫu như Toán, Ngữ văn hoặc Tiếng Anh, chọn học liệu từ thư viện rồi mở từng bài cho lớp."],
    ["Luyện tập và nhận phản hồi", "Học sinh làm trắc nghiệm, ôn từ vựng bằng flashcard, luyện nói và nộp bài viết. Giáo viên chấm bài viết và gửi nhận xét ngay trong lớp."],
    ["Thi thử có giới hạn thời gian", "Hệ thống lưu câu trả lời trong lúc làm bài. Sau khi nộp bài, học sinh xem lại đáp án, còn giáo viên có thể tải bảng điểm của lớp."],
  ],
};

export const planner = {
  name: "Planner",
  title: "Planner | Ứng dụng trợ lý học tập và giảng dạy cho học sinh, giáo viên THPT",
  description: "Planner có chế độ học sinh và chế độ giáo viên (lịch dạy, điểm danh, sổ điểm, giáo án, lịch công tác). Học sinh THPT xem thời khóa biểu, nhắc bài tập, theo dõi lịch thi, tính điểm trung bình theo hệ số và học tập tập trung với Pomodoro. Lưu lại điểm, bài tập và ghi chú qua từng học kỳ suốt quá trình học, dữ liệu lưu ngay trên máy.",
  summary: "Ứng dụng trên điện thoại cho học sinh và giáo viên: học sinh có thời khóa biểu, bài tập, lịch thi, điểm số và Pomodoro; giáo viên có lịch dạy, điểm danh, sổ điểm, giáo án và lịch công tác.",
  teacherFeatures: [
    ["Lịch dạy và sổ dạy học", "Xếp tiết dạy lặp hàng tuần, báo trùng giờ, đổi lịch từng buổi. Mỗi buổi ghi nội dung đã dạy, việc cho buổi sau và điểm danh có mặt, vắng, có phép, đi muộn."],
    ["Chia theo học kỳ", "Lớp, giáo án và lịch công tác thuộc từng học kỳ. Sang học kỳ mới có thể chuyển nguyên danh sách lớp và học sinh, còn lịch dạy, điểm và giáo án bắt đầu trống. Học kỳ cũ được lưu trữ để xem lại bất cứ lúc nào."],
    ["Lớp dạy và danh sách học sinh", "Mỗi lớp có môn, khối và danh sách học sinh nhập hoặc dán từ bảng tính. Đánh dấu học sinh đã rời lớp mà vẫn giữ lịch sử điểm danh."],
    ["Sổ điểm theo lớp", "Nhập điểm thường xuyên, giữa kỳ, cuối kỳ cho từng học sinh, tự tính điểm trung bình theo hệ số 1, 2, 3 và điểm trung bình lớp, xuất CSV để mở bằng Excel."],
    ["Giáo án và bài giảng", "Soạn giáo án ngay trong app hoặc đính kèm tệp PDF, Word, slide. Sắp xếp theo khối, môn và lớp, tìm theo tên hoặc nội dung."],
    ["Theo dõi và chấm bài", "Tạo bài cần theo dõi cho từng lớp, ghi nhận ai đã nộp, nhập điểm và nhận xét, lọc những bài đã nộp còn chờ chấm."],
    ["Lịch công tác", "Lưu lịch coi thi, ra đề, họp và sinh hoạt chuyên môn, có phòng, ghi chú và nhắc trước một giờ."],
    ["Hồ sơ và sao lưu", "Thông tin giáo viên hiện trên trang Hôm nay và ở đầu các tệp CSV xuất ra. Toàn bộ dữ liệu có thể sao lưu ra một tệp và khôi phục khi đổi máy."],
  ],
  features: [
    ["Hồ sơ học tập suốt quá trình học", "Điểm, bài tập, lịch thi, điểm danh và ghi chú được lưu theo từng học kỳ. Học kỳ cũ có thể lưu trữ nhưng vẫn giữ nguyên điểm, nên học sinh xem lại được cả quá trình học từ đầu cấp đến nay."],
    ["Thời khóa biểu và điểm danh", "Xem tiết đang học và tiết sắp tới, báo trùng giờ, đánh dấu có mặt hoặc vắng theo từng tiết."],
    ["Bài tập và nhắc hạn", "Theo dõi bài tập theo môn và mức ưu tiên, thấy ngay bài quá hạn hoặc sắp đến hạn."],
    ["Lịch thi và đếm ngược", "Lưu ngày giờ, phòng thi, số báo danh và danh sách đồ cần mang theo cho từng kỳ thi."],
    ["Điểm theo hệ số 1, 2, 3", "Nhập điểm thường xuyên, giữa kỳ, cuối kỳ. App tính điểm trung bình, xếp loại học lực và cho biết cần bao nhiêu điểm để lên loại."],
    ["Ghi chú và trợ lý AI", "Ghi chú bài học có danh sách việc cần làm. Có thể dùng khóa Gemini của riêng bạn để tóm tắt và tạo câu hỏi ôn tập."],
    ["Pomodoro và tổng kết tuần", "Học tập trung theo phiên, xem thời gian học theo môn và chuỗi ngày học liên tục."],
  ],
  shots: [
    { file: "planner-hom-nay.webp", title: "Hôm nay", caption: "Tiết đang học kèm đếm ngược, bài tập quá hạn, thời gian tập trung và các tiết trong ngày." },
    { file: "planner-lich-hoc.webp", title: "Lịch học", caption: "Thời khóa biểu theo thứ, hiển thị môn, phòng và giáo viên của từng tiết." },
    { file: "planner-bai-tap.webp", title: "Bài tập", caption: "Bài tập chia theo quá hạn, ngày mai, tuần này và sau này, kèm mức ưu tiên và môn học." },
    { file: "planner-lich-thi.webp", title: "Lịch thi", caption: "Đếm ngược tới kỳ thi gần nhất, danh sách các môn thi và đồ còn phải chuẩn bị." },
    { file: "planner-mon-hoc.webp", title: "Môn học và điểm", caption: "Điểm trung bình học kỳ, xếp loại học lực và điểm từng môn theo hệ số." },
    { file: "planner-chi-tiet-mon.webp", title: "Bảng điểm từng môn", caption: "Nhập điểm thường xuyên, giữa kỳ, cuối kỳ và xem điểm cần đạt ở cột còn lại để lên Giỏi hoặc Khá." },
    { file: "planner-ghi-chu.webp", title: "Ghi chú", caption: "Ghi chú theo môn, ghim ghi chú quan trọng và đánh dấu các việc cần làm." },
    { file: "planner-pomodoro.webp", title: "Pomodoro", caption: "Hẹn giờ tập trung, thống kê số phiên và thời gian học theo môn trong 7 ngày." },
  ],
  teacherShots: [
    { file: "planner-gv-hom-nay.webp", title: "Hôm nay của giáo viên", caption: "Tiết đang dạy kèm đếm ngược, số bài cần chấm, lối tắt thêm tiết dạy, giáo án, bài chấm và lịch công tác." },
    { file: "planner-gv-lich-day.webp", title: "Lịch dạy", caption: "Lịch dạy theo tuần, chọn ngày để xem các tiết, đổi lịch từng buổi và báo trùng giờ." },
    { file: "planner-gv-so-day.webp", title: "Sổ dạy và điểm danh", caption: "Ghi nội dung đã dạy, việc cho tiết sau và điểm danh có mặt, vắng, có phép, đi muộn từng học sinh." },
    { file: "planner-gv-lop-day.webp", title: "Lớp dạy", caption: "Danh sách lớp theo môn và khối, lối tắt tới sổ điểm và giáo án của từng lớp." },
    { file: "planner-gv-so-diem.webp", title: "Sổ điểm", caption: "Nhập điểm thường xuyên, giữa kỳ, cuối kỳ, tự tính điểm trung bình theo hệ số và xuất CSV cho Excel." },
    { file: "planner-gv-giao-an.webp", title: "Giáo án", caption: "Giáo án và bài giảng chia theo khối, môn, lớp; tìm nhanh theo tên hoặc nội dung, đính kèm PDF, Word, slide." },
    { file: "planner-gv-cham-bai.webp", title: "Chấm bài", caption: "Theo dõi bài nộp từng lớp, hạn nộp và số bài đã nộp đang chờ chấm." },
    { file: "planner-gv-lich-cong-tac.webp", title: "Lịch công tác", caption: "Lịch coi thi, họp tổ, sinh hoạt chuyên môn, ra đề kèm phòng và nhắc trước một giờ." },
  ],
};
