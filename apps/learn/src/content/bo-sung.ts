import type { Module, QuizSet } from "./types";

type Example = [question: string, choices: string[], answer: number, explanation: string];

function quiz(id: string, title: string, examples: Example[], passage?: string): QuizSet {
  return {
    id, title, tag: "Vận dụng", passage,
    questions: examples.map(([q, options, answer, explain], i) => ({ id: `${id}-${i + 1}`, q, options, answer, explain })),
  };
}

export const extraModules: Record<string, Module[]> = {
  toan: [
    { kind: "quiz", slug: "toan-van-dung", title: "Toán vận dụng", desc: "Hàm số, xác suất và bài toán đo đạc.", color: "#1c49bb", sets: [
      quiz("dai-so-xac-suat", "Hàm số và xác suất", [
        ["Với y = 2x − 3, giá trị của y khi x = 4 là bao nhiêu?", ["11", "5", "8", "−5"], 1, "Thay x = 4: y = 2 × 4 − 3 = 5."],
        ["Đường thẳng y = −3x + 2 cắt trục tung tại điểm nào?", ["(2; 0)", "(0; −3)", "(0; 2)", "(−3; 0)"], 2, "Trên trục tung, x = 0 nên y = 2."],
        ["Một túi có 3 bi xanh và 2 bi đỏ. Lấy ngẫu nhiên 1 viên. Xác suất lấy bi đỏ là bao nhiêu?", ["2/3", "3/5", "1/5", "2/5"], 3, "Có 2 kết quả thuận lợi trong 5 viên bi cùng khả năng được chọn."],
        ["Gieo một xúc xắc cân đối. Xác suất xuất hiện số chấm lớn hơn 4 là bao nhiêu?", ["1/3", "1/2", "1/6", "2/3"], 0, "Hai mặt thuận lợi là 5 và 6, trên tổng số 6 mặt."],
        ["Số trung bình cộng của 4, 6, 8 và 10 là bao nhiêu?", ["6", "7", "8", "9"], 1, "(4 + 6 + 8 + 10) ÷ 4 = 7."],
      ]),
      quiz("do-dac", "Hình học và đo đạc", [
        ["Bản đồ tỉ lệ 1:50.000. Hai điểm cách nhau 3 cm trên bản đồ. Khoảng cách thực tế là bao nhiêu?", ["150 m", "500 m", "1,5 km", "15 km"], 2, "3 × 50.000 = 150.000 cm = 1,5 km."],
        ["Hình thang có đáy 6 cm và 10 cm, chiều cao 4 cm. Diện tích bằng bao nhiêu?", ["16 cm²", "24 cm²", "64 cm²", "32 cm²"], 3, "(6 + 10) × 4 ÷ 2 = 32 cm²."],
        ["Một chiếc thang 5 m tựa vào tường đứng. Chân thang cách tường 3 m. Đầu thang cao bao nhiêu?", ["4 m", "2 m", "5,8 m", "8 m"], 0, "Độ cao là cạnh góc vuông, bằng √(5² − 3²) = 4 m."],
        ["Hình lập phương cạnh 4 cm có diện tích toàn phần bằng bao nhiêu?", ["64 cm²", "96 cm²", "16 cm²", "24 cm²"], 1, "Sáu mặt vuông, mỗi mặt có diện tích 4² = 16 cm²."],
        ["Hai tam giác đồng dạng có tỉ số cạnh tương ứng 1:3. Tỉ số diện tích là bao nhiêu?", ["1:3", "1:6", "1:9", "1:27"], 2, "Tỉ số diện tích bằng bình phương tỉ số cạnh."],
      ]),
    ] },
  ],
  "ngu-van": [
    { kind: "quiz", slug: "doc-hieu-van-ban", title: "Đọc hiểu và tiếng Việt", desc: "Luyện nhận diện chi tiết, ngôi kể và tác dụng của biện pháp tu từ.", color: "#1c49bb", sets: [
      quiz("goc-san", "Đọc hiểu truyện ngắn", [
        ["Đoạn văn được kể bằng ngôi nào?", ["Ngôi thứ nhất", "Ngôi thứ hai", "Ngôi thứ ba", "Không có người kể"], 0, "Người kể xưng “tôi” và kể chuyện mình trực tiếp tham gia."],
        ["Chi tiết nào cho thấy bà vẫn quan tâm tới người kể khi đi vắng?", ["Chiếc ghế tre cũ", "Nắng chiếu qua hiên", "Mảnh giấy dặn nhớ ăn trưa", "Chú mèo nằm dưới bậc thềm"], 2, "Lời nhắn “Nhớ ăn trưa đúng giờ” thể hiện sự quan tâm của bà."],
        ["Ở cuối đoạn, nhân vật “tôi” làm gì?", ["Đóng cửa hiên", "Rót thêm một chén trà", "Dời chiếc ghế ra sân", "Viết thư cho bà"], 1, "Nhân vật rót thêm chén trà và đặt cạnh ghế như thói quen của hai bà cháu."],
        ["Tâm trạng phù hợp nhất với cử chỉ cuối đoạn là gì?", ["Giận dữ", "Sợ hãi", "Thờ ơ", "Nhớ thương"], 3, "Cử chỉ chuẩn bị chén trà cho người vắng mặt gợi nỗi nhớ bà."],
      ], "Chiều ấy tôi về muộn. Ngoài hiên, cái ghế tre của bà vẫn đặt ở chỗ cũ. Nắng chiếu qua hiên, chú mèo nằm im dưới bậc thềm. Trên bàn có một mảnh giấy: “Nhớ ăn trưa đúng giờ”. Bà đã sang nhà dì từ sáng. Tôi rót thêm một chén trà, đặt cạnh ghế, như những buổi chiều hai bà cháu vẫn ngồi cùng nhau."),
      quiz("tieng-viet", "Tiếng Việt trong ngữ cảnh", [
        ["Trong câu “Hàng tre đứng canh lối xóm”, tác giả dùng biện pháp nào?", ["So sánh", "Nhân hoá", "Điệp ngữ", "Nói quá"], 1, "Động tác “đứng canh” của con người được gán cho hàng tre."],
        ["Từ “tuy nhiên” thường biểu thị quan hệ gì giữa hai ý?", ["Nguyên nhân", "Liệt kê", "Tăng tiến", "Tương phản"], 3, "“Tuy nhiên” báo hiệu ý sau có sự đối lập hoặc giới hạn ý trước."],
        ["Trong câu “Lũ trẻ chạy nhanh như gió”, từ nào trực tiếp nối hai vế so sánh?", ["chạy", "nhanh", "như", "gió"], 2, "“Như” nối hoạt động chạy của lũ trẻ với hình ảnh gió."],
        ["Cách nào phù hợp nhất để bảo vệ một luận điểm?", ["Dùng lí lẽ đi kèm dẫn chứng cụ thể", "Lặp lại luận điểm", "Chỉ mô tả cảm xúc", "Kể một chuyện không liên quan"], 0, "Lí lẽ giải thích vì sao luận điểm hợp lí, còn dẫn chứng minh họa cho lí lẽ."],
      ]),
    ] },
    { kind: "writing", slug: "viet-thuc-hanh", title: "Viết nghị luận và cảm nhận", desc: "Vận dụng dẫn chứng để viết và nhận nhận xét từ giáo viên.", color: "#864127", tasks: [
      { id: "viet-doc-sach", title: "Xây dựng thói quen đọc sách", minWords: 150, minutes: 25, prompt: "Viết một đoạn văn khoảng 200 chữ đề xuất một cách giúp học sinh hình thành thói quen đọc sách. Giải thích vì sao cách đó khả thi và nêu một ví dụ.", tips: ["Chọn một biện pháp cụ thể.", "Nêu khó khăn thường gặp và cách vượt qua.", "Dùng ví dụ để làm rõ tính khả thi."] },
      { id: "viet-ky-niem", title: "Kể về một đồ vật có ý nghĩa", minWords: 180, minutes: 30, prompt: "Kể về một đồ vật gắn với một kỉ niệm của em. Dùng ít nhất một chi tiết cảm giác (âm thanh, màu sắc hoặc mùi hương) để người đọc hình dung được kỉ niệm.", tips: ["Chọn kỉ niệm có tình huống rõ ràng.", "Kết hợp kể và miêu tả.", "Kết thúc bằng ý nghĩa của đồ vật đối với em."] },
    ] },
  ],
  "dia-ly": [
    { kind: "quiz", slug: "ban-do-du-lieu", title: "Bản đồ và số liệu", desc: "Đọc tỉ lệ, nhận diện địa hình và xử lý bảng số liệu giả định.", color: "#13726e", sets: [
      quiz("ban-do", "Kỹ năng đọc bản đồ", [
        ["Trên bản đồ hướng Bắc ở phía trên, phía bên phải là hướng nào?", ["Tây", "Nam", "Đông", "Tây Bắc"], 2, "Khi Bắc ở phía trên thì Đông ở bên phải."],
        ["Điểm nằm trên đường vĩ tuyến 20°B thuộc bán cầu nào?", ["Bắc", "Nam", "Đông", "Tây"], 0, "Kí hiệu B chỉ vĩ độ Bắc, tức phía bắc xích đạo."],
        ["Các đường đồng mức càng sít nhau thể hiện điều gì?", ["Địa hình càng bằng phẳng", "Sông càng rộng", "Lượng mưa càng lớn", "Địa hình càng dốc"], 3, "Độ cao thay đổi nhiều trên khoảng cách ngang ngắn."],
        ["Bản đồ nào thường biểu diễn chi tiết nhất cùng một khu vực?", ["1:2.000.000", "1:10.000", "1:500.000", "1:100.000"], 1, "Tỉ lệ 1:10.000 lớn nhất trong các đáp án, nên biểu diễn được nhiều chi tiết hơn."],
        ["Kinh tuyến gốc có kinh độ bao nhiêu?", ["90°Đ", "180°", "0°", "90°T"], 2, "Kinh tuyến gốc có kinh độ 0°."],
      ]),
      quiz("so-lieu", "Đọc số liệu thời tiết", [
        ["Tháng nào có lượng mưa cao nhất?", ["Tháng 1", "Tháng 4", "Tháng 7", "Tháng 10"], 2, "Tháng 7 có 240 mm, lớn hơn ba tháng còn lại."],
        ["Chênh lệch nhiệt độ giữa tháng 7 và tháng 1 là bao nhiêu?", ["6°C", "12°C", "24°C", "48°C"], 1, "30 − 18 = 12°C."],
        ["Tổng lượng mưa của bốn tháng được cho là bao nhiêu?", ["310 mm", "370 mm", "420 mm", "440 mm"], 3, "20 + 60 + 240 + 120 = 440 mm."],
        ["Có thể tính tổng lượng mưa cả năm từ bảng này không?", ["Chưa, còn thiếu số liệu tám tháng", "Có, tổng là 440 mm", "Có, tổng là 1.760 mm", "Có, tổng là 240 mm"], 0, "Bảng chỉ cho bốn tháng và không có thông tin về các tháng khác."],
      ], "Bảng số liệu giả định tại trạm A\nTháng 1 · 18°C · 20 mm\nTháng 4 · 24°C · 60 mm\nTháng 7 · 30°C · 240 mm\nTháng 10 · 25°C · 120 mm"),
    ] },
  ],
  "lich-su": [
    { kind: "quiz", slug: "lich-su-can-dai", title: "Lịch sử Việt Nam hiện đại", desc: "Sắp xếp sự kiện, đọc thông tin và phân biệt ý nghĩa của các mốc lịch sử.", color: "#864127", sets: [
      quiz("moc-the-ky-20", "Các mốc thế kỷ XX", [
        ["Sự kiện nào gắn với ngày 2/9/1945 tại Quảng trường Ba Đình?", ["Kí Hiệp định Genève", "Công bố Tuyên ngôn Độc lập", "Khai mạc Hội nghị Paris", "Tổng tuyển cử đầu tiên"], 1, "Chủ tịch Hồ Chí Minh đọc Tuyên ngôn Độc lập tại Quảng trường Ba Đình."],
        ["Sắp xếp các mốc sau theo thứ tự thời gian.", ["Paris → Điện Biên Phủ → Tuyên ngôn Độc lập", "Điện Biên Phủ → Tuyên ngôn Độc lập → Paris", "Tuyên ngôn Độc lập → Paris → Điện Biên Phủ", "Tuyên ngôn Độc lập → Điện Biên Phủ → Hiệp định Paris"], 3, "Các mốc lần lượt diễn ra năm 1945, 1954 và 1973."],
        ["Hiệp định Paris về chấm dứt chiến tranh, lập lại hòa bình ở Việt Nam được kí năm nào?", ["1954", "1968", "1973", "1975"], 2, "Hiệp định Paris được kí năm 1973."],
        ["Quốc hội quyết định tên nước là Cộng hòa xã hội chủ nghĩa Việt Nam vào năm nào?", ["1976", "1975", "1945", "1954"], 0, "Quốc hội khóa VI quyết định tên nước tại kỳ họp thứ nhất năm 1976."],
        ["Ngày 30/4/1975 gắn với kết quả nào?", ["Mở đầu khởi nghĩa Lam Sơn", "Kết thúc Chiến dịch Hồ Chí Minh", "Công bố Tuyên ngôn Độc lập", "Kí Hiệp định Genève"], 1, "Chiến dịch Hồ Chí Minh kết thúc ngày 30/4/1975."],
      ]),
      quiz("doc-dong-thoi-gian", "Đọc dòng thời gian", [
        ["Khoảng cách giữa mốc 1945 và mốc 1954 là bao nhiêu năm?", ["8", "10", "9", "19"], 2, "1954 − 1945 = 9 năm."],
        ["Mốc nào nằm giữa chiến thắng Điện Biên Phủ và ngày 30/4/1975 trong đoạn thông tin?", ["Tuyên ngôn Độc lập", "Hiệp định Paris", "Quốc hội khóa VI", "Khởi nghĩa Lam Sơn"], 1, "Mốc Hiệp định Paris năm 1973 nằm giữa 1954 và 1975."],
        ["Sự kiện nào trong đoạn thông tin là một mốc ngoại giao?", ["Chiến thắng Điện Biên Phủ", "Kết thúc Chiến dịch Hồ Chí Minh", "Cả ba sự kiện còn lại", "Kí Hiệp định Paris"], 3, "Hiệp định Paris là kết quả của quá trình đàm phán ngoại giao."],
        ["Dòng thời gian trên phù hợp nhất để trả lời câu hỏi nào?", ["Các sự kiện diễn ra theo thứ tự nào?", "Có bao nhiêu người tham gia từng sự kiện?", "Mỗi sự kiện có nguyên nhân sâu xa nào?", "Các nhân chứng nhớ lại sự kiện ra sao?"], 0, "Dòng thời gian thể hiện thứ tự và năm diễn ra các sự kiện."],
      ], "1945 · Công bố Tuyên ngôn Độc lập\n1954 · Chiến thắng Điện Biên Phủ\n1973 · Kí Hiệp định Paris\n1975 · Kết thúc Chiến dịch Hồ Chí Minh"),
    ] },
  ],
  "tieng-anh": [
    { kind: "quiz", slug: "english-application", title: "Tiếng Anh thực hành B1–B2", desc: "Đọc thông báo, suy luận từ ngữ cảnh và vận dụng ngữ pháp trong tình huống thực tế.", color: "#1c49bb", sets: [
      quiz("library-notice", "Reading · Library Repair Café", [
        ["Why should visitors bring spare parts?", ["The volunteers only repair phones.", "The café may not have the parts they need.", "The library sells spare parts at the door.", "It is a requirement for registration."], 1, "The announcement says there is only a small stock of parts."],
        ["What must visitors do before the event?", ["Pay an entrance fee.", "Borrow a tool kit.", "Register online by Thursday.", "Attend a safety course."], 2, "Places are limited, so visitors are asked to register online by Thursday."],
        ["Which item can be accepted according to the notice?", ["A leaking gas cooker", "A broken heater", "A refrigerator", "A torn bag"], 3, "The notice allows clothes and bags but excludes gas appliances and large electrical items."],
        ["What is the main purpose of the event?", ["To teach people how to repair belongings with some help.", "To replace damaged objects free of charge.", "To collect broken electrical goods.", "To sell second-hand books."], 0, "Volunteers guide visitors as they carry out simple repairs themselves."],
        ["The word “stock” is closest in meaning to…", ["loan", "supply", "price", "guide"], 1, "A stock is a supply of items kept for future use."],
      ], "This Saturday the library will turn its meeting room into a Repair Café. Volunteers will guide you through simple repairs to clothes, bags and bicycles. Bring any spare parts you already have because there is only a small stock. We cannot accept gas appliances or large electrical items. The event is free, but spaces are limited. Register online by Thursday."),
      quiz("everyday-english", "Language in use · Plans and explanations", [
        ["If you email me the notes tonight, I ___ them before the meeting.", ["read", "will read", "would read", "had read"], 1, "Use ‘will’ for the likely future result of a first conditional."],
        ["Choose the natural request: ___ you mind opening the window?", ["Would", "Should", "Must", "Did"], 0, "‘Would you mind + -ing?’ is a polite request."],
        ["The bus was delayed, ___ we arrived after the talk had begun.", ["although", "unless", "so", "while"], 2, "‘So’ introduces the result of the delay."],
        ["I have lived here ___ 2021.", ["from", "during", "for", "since"], 3, "Use ‘since’ with a starting point in time."],
        ["Which sentence gives a reason?", ["I turned off the light, so the room was dark.", "I took a jacket because the forecast said it would be cold.", "I stayed in town and called a friend.", "I called before I left."], 1, "‘Because’ introduces the reason for taking a jacket."],
      ]),
    ] },
    { kind: "writing", slug: "english-writing-practice", title: "Viết theo tình huống B1–B2", desc: "Luyện thư trang trọng và đoạn văn nêu quan điểm.", color: "#864127", tasks: [
      { id: "course-enquiry", title: "Email requesting course information", minWords: 100, minutes: 20, prompt: "You are interested in a weekend photography course. Write an email to the organizer. Ask about dates, equipment and the total price, and explain your level of experience.", tips: ["Use a polite greeting and closing.", "Explain why you are writing.", "Group your questions logically."] },
      { id: "bike-lanes", title: "Opinion paragraph · Bicycle lanes", minWords: 150, minutes: 25, prompt: "Should towns use more road space for bicycle lanes? State your opinion, support it with two reasons, and consider one possible objection.", tips: ["State your position clearly.", "Use examples to support your points.", "Respond to the objection before you conclude."] },
    ] },
  ],
};
