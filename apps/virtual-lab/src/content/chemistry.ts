import { b } from "../lib/lang";
import type { ExpContent } from "./types";

export const CHEMISTRY: ExpContent[] = [
  {
    id: "chuan-do",
    subject: "hoa",
    title: b("Chuẩn độ axit - bazơ", "Acid-base titration"),
    summary: b("Nhỏ bazơ vào axit, đọc pH và màu chất chỉ thị.", "Add base to acid and read the pH and indicator colour."),
    level: "Trung bình",
    minutes: 12,
    objectives: [
      b("Hiểu điểm tương đương: khi axit và bazơ phản ứng vừa đủ.", "Understand the equivalence point: acid and base react exactly."),
      b("Đọc đường cong chuẩn độ và màu của chất chỉ thị.", "Read a titration curve and the colour of an indicator."),
      b("Tự tìm quan hệ giữa nồng độ và thể tích tại điểm tương đương.", "Find the relationship between concentration and volume at the equivalence point."),
    ],
    prediction: {
      q: b("Nhỏ NaOH 0,1 M vào 25 mL HCl 0,1 M. Dung dịch có pH = 7 khi nào?", "NaOH (0.1 M) is added to 25 mL of HCl (0.1 M). When does the pH reach 7?"),
      options: [b("Sau khi thêm 12,5 mL", "after adding 12.5 mL"), b("Sau khi thêm 25 mL", "after adding 25 mL"), b("Sau khi thêm 50 mL", "after adding 50 mL"), b("pH không bao giờ đạt 7", "never")],
      answer: 1,
      explain: b("pH = 7 khi lượng bazơ vừa đủ trung hòa axit (điểm tương đương). Đổi nồng độ và thể tích rồi so sánh V tương đương với các giá trị đã chọn.", "The pH is 7 when there is just enough base to neutralise the acid (the equivalence point). Change the concentrations and volumes, then compare the equivalence volume with your choices."),
    },
    formulas: [
      { expr: String.raw`C_A \, V_A = C_B \, V_B`, text: b("Tại điểm tương đương (axit, bazơ mạnh, đơn chức)", "At the equivalence point (strong, monoprotic acid and base)") },
      { expr: String.raw`\mathrm{pH} = -\log_{10}\left[\mathrm{H^{+}}\right]`, text: b("Định nghĩa pH", "Definition of pH") },
      { expr: String.raw`\mathrm{pH} + \mathrm{pOH} = 14`, text: b("Ở 25 °C", "At 25 °C") },
      { expr: String.raw`n = C \cdot V`, text: b("Số mol = nồng độ × thể tích", "Moles = concentration × volume") },
    ],
    insight: b("Bước nhảy pH rất dốc quanh điểm tương đương nên các chất chỉ thị khác nhau vẫn đổi màu gần như cùng lúc.", "The pH jump is so steep near the equivalence point that different indicators change colour at almost the same moment."),
    applications: [
      b("Kiểm tra độ chua của nước giải khát, giấm, sữa trong nhà máy thực phẩm.", "Checking the acidity of drinks, vinegar and milk in food factories."),
      b("Xử lý nước thải: trung hòa axit hoặc bazơ trước khi xả ra môi trường.", "Wastewater treatment: neutralising acids or bases before release."),
      b("Y tế và dược phẩm: xác định hàm lượng hoạt chất trong thuốc.", "Medicine: determining how much active ingredient a drug contains."),
    ],
    vocab: [
      { en: "acid", vi: "axit", ex: b("Hydrochloric acid is a strong acid.", "Axit clohiđric là một axit mạnh.") },
      { en: "base", vi: "bazơ", ex: b("Sodium hydroxide is a strong base.", "Natri hiđroxit là một bazơ mạnh.") },
      { en: "titration", vi: "chuẩn độ", ex: b("We use titration to find an unknown concentration.", "Ta dùng chuẩn độ để tìm nồng độ chưa biết.") },
      { en: "indicator", vi: "chất chỉ thị", ex: b("The indicator turns pink in a basic solution.", "Chất chỉ thị chuyển hồng trong dung dịch bazơ.") },
      { en: "equivalence point", vi: "điểm tương đương", ex: b("At the equivalence point the pH is 7.", "Tại điểm tương đương pH bằng 7.") },
      { en: "neutralization", vi: "sự trung hòa", ex: b("Neutralization produces salt and water.", "Phản ứng trung hòa tạo ra muối và nước.") },
      { en: "burette", vi: "buret", ex: b("Fill the burette with the base solution.", "Đổ dung dịch bazơ vào buret.") },
      { en: "flask", vi: "bình tam giác", ex: b("Swirl the flask gently while adding base.", "Lắc nhẹ bình khi nhỏ bazơ vào.") },
      { en: "concentration", vi: "nồng độ", ex: b("The concentration is measured in moles per litre.", "Nồng độ đo bằng mol trên lít.") },
    ],
    quiz: [
      { q: b("Dung dịch HCl 0,1 M có pH bằng:", "A 0.1 M HCl solution has a pH of:"), options: [b("0", "0"), b("1", "1"), b("7", "7"), b("13", "13")], answer: 1, why: b("[H⁺] = 0,1 M = 10⁻¹ nên pH = 1.", "[H⁺] = 0.1 M = 10⁻¹, so pH = 1.") },
      { q: b("Chuẩn độ 20 mL HCl 0,2 M bằng NaOH 0,1 M, cần bao nhiêu mL NaOH?", "To titrate 20 mL of 0.2 M HCl with 0.1 M NaOH, you need:"), options: [b("10 mL", "10 mL"), b("20 mL", "20 mL"), b("40 mL", "40 mL"), b("80 mL", "80 mL")], answer: 2, why: b("V_B = 0,2·20/0,1 = 40 mL.", "V_B = 0.2·20/0.1 = 40 mL.") },
      { q: b("Sau điểm tương đương, nhỏ thêm NaOH thì pH:", "After the equivalence point, adding more NaOH makes the pH:"), options: [b("Giảm xuống dưới 7", "fall below 7"), b("Giữ nguyên 7", "stay at 7"), b("Tăng mạnh lên trên 7", "rise sharply above 7"), b("Về 0", "drop to 0")], answer: 2, why: b("Bazơ dư làm [OH⁻] tăng nên pH tăng nhanh.", "Excess base raises [OH⁻], so the pH climbs quickly.") },
    ],
  },
  {
    id: "toc-do-phan-ung",
    subject: "hoa",
    title: b("Tốc độ phản ứng", "Reaction rate"),
    summary: b("Nhiệt độ và nồng độ làm các hạt va chạm thế nào?", "How do temperature and concentration change particle collisions?"),
    level: "Trung bình",
    minutes: 12,
    objectives: [
      b("Hiểu vì sao tăng nhiệt độ và nồng độ làm phản ứng nhanh hơn (thuyết va chạm).", "Understand why higher temperature and concentration speed up reactions (collision theory)."),
      b("Đo tốc độ phản ứng bằng số va chạm hiệu quả mỗi giây.", "Measure the reaction rate as effective collisions per second."),
      b("Tìm quan hệ giữa tốc độ và nồng độ từ số liệu có nhiễu như thực tế.", "Find the link between rate and concentration from noisy, realistic data."),
    ],
    prediction: {
      q: b("Tăng gấp đôi số hạt trong cùng thể tích (nồng độ gấp đôi). Số va chạm giữa các hạt sẽ tăng khoảng:", "If the number of particles in the same volume doubles (double concentration), the number of collisions grows by about:"),
      options: [b("1,5 lần", "1.5 times"), b("2 lần", "2 times"), b("4 lần", "4 times"), b("Không đổi", "no change")],
      answer: 2,
      explain: b("Mỗi hạt gặp nhiều hạt khác hơn, và có nhiều hạt hơn để gặp, nên số cặp va chạm tăng theo bình phương nồng độ. Hãy vẽ tốc độ theo số hạt và xem số mũ.", "Each particle meets more partners, and there are more particles, so collision pairs grow with the square of the concentration. Plot rate against particle count and read the exponent."),
    },
    formulas: [
      { expr: String.raw`\text{rate} \propto [A]^{2}`, text: b("Hai hạt cùng loại va chạm", "Two particles of the same kind collide") },
      { expr: String.raw`k = A\, e^{-E_a / RT}`, text: b("Phương trình Arrhenius", "Arrhenius equation") },
      { expr: String.raw`v = k\,[A]^{m}\,[B]^{n}`, text: b("Định luật tốc độ tổng quát", "General rate law") },
    ],
    insight: b("Số liệu có nhiễu vì va chạm là ngẫu nhiên. Ghi nhiều lần và nhìn xu hướng chung, giống như trong phòng thí nghiệm thật.", "The data are noisy because collisions are random. Record several times and look at the trend, just as in a real lab."),
    applications: [
      b("Tủ lạnh làm chậm phản ứng phân hủy nên thực phẩm lâu hỏng.", "A fridge slows the decay reactions, so food lasts longer."),
      b("Nồi áp suất nấu nhanh hơn vì nhiệt độ cao làm phản ứng nhanh hơn.", "A pressure cooker cooks faster because higher temperature speeds up reactions."),
      b("Nghiền nhỏ chất rắn hoặc dùng chất xúc tác để công nghiệp sản xuất nhanh và tiết kiệm năng lượng.", "Grinding solids or using catalysts makes industrial production faster and cheaper in energy."),
    ],
    vocab: [
      { en: "reaction rate", vi: "tốc độ phản ứng", ex: b("Heat increases the reaction rate.", "Nhiệt làm tăng tốc độ phản ứng.") },
      { en: "collision", vi: "va chạm", ex: b("Only some collisions lead to a reaction.", "Chỉ một số va chạm dẫn đến phản ứng.") },
      { en: "particle", vi: "hạt", ex: b("The particles move faster when it is hot.", "Các hạt chuyển động nhanh hơn khi nóng.") },
      { en: "activation energy", vi: "năng lượng hoạt hóa", ex: b("Particles need activation energy to react.", "Các hạt cần năng lượng hoạt hóa để phản ứng.") },
      { en: "temperature", vi: "nhiệt độ", ex: b("Temperature is measured in kelvin.", "Nhiệt độ đo bằng kelvin.") },
      { en: "catalyst", vi: "chất xúc tác", ex: b("A catalyst lowers the activation energy.", "Chất xúc tác làm giảm năng lượng hoạt hóa.") },
      { en: "kinetic energy", vi: "động năng", ex: b("Kinetic energy rises with temperature.", "Động năng tăng theo nhiệt độ.") },
      { en: "effective", vi: "hiệu quả", ex: b("An effective collision breaks chemical bonds.", "Một va chạm hiệu quả làm đứt liên kết hóa học.") },
    ],
    quiz: [
      { q: b("Vì sao tăng nhiệt độ làm phản ứng nhanh hơn?", "Why does raising the temperature speed up a reaction?"), options: [b("Hạt to ra", "Particles get bigger"), b("Nhiều hạt có đủ năng lượng để va chạm hiệu quả", "More particles have enough energy for effective collisions"), b("Hạt đứng yên", "Particles stop moving"), b("Số hạt tăng", "The number of particles increases")], answer: 1, why: b("Nhiệt độ cao thì tỉ lệ hạt vượt ngưỡng năng lượng hoạt hóa tăng.", "At higher temperature more particles exceed the activation energy.") },
      { q: b("Nếu năng lượng hoạt hóa cao hơn (giữ nguyên nhiệt độ), tốc độ phản ứng:", "If the activation energy is higher (same temperature), the reaction rate:"), options: [b("Tăng", "rises"), b("Giảm", "falls"), b("Không đổi", "is unchanged"), b("Gấp đôi", "doubles")], answer: 1, why: b("Ít va chạm vượt được ngưỡng nên tốc độ giảm.", "Fewer collisions clear the threshold, so the rate drops.") },
    ],
  },
];
