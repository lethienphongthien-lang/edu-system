import { b, type B } from "./lang";
import type { Fit } from "./fit";

export interface Relation {
  sentence: B;
  quality: B;
  level: "high" | "mid" | "low";
}

/** Bỏ phần đơn vị trong ngoặc: "Tầm xa R (m)" -> "Tầm xa R". */
export const plain = (label: string) => label.replace(/\s*\([^)]*\)/g, "").trim();

/** Hạ chữ cái đầu nếu là một từ ("Tầm xa R" -> "tầm xa R"), giữ nguyên ký hiệu ("v₀", "R"). */
const isUpper = (c: string) => c !== c.toLowerCase();
const isLowerLetter = (c: string) => c === c.toLowerCase() && c !== c.toUpperCase();
const inline = (label: string) => (label.length > 1 && isUpper(label[0]) && isLowerLetter(label[1]) ? label[0].toLowerCase() + label.slice(1) : label);
/** Viết hoa đầu câu, trừ khi câu bắt đầu bằng một ký hiệu ("v₀", "R", "T"). */
const cap = (text: string) => (text.length > 1 && isLowerLetter(text[1]) ? text.charAt(0).toUpperCase() + text.slice(1) : text);

const NICE = [-2, -1, -0.5, 0, 0.5, 1, 2, 3];

/** Diễn đạt kết quả khớp số liệu thành một câu dễ hiểu cho học sinh. */
export function describeRelation(fit: Fit, xName: string, yName: string, range: { xMax: number; yMax: number }): Relation {
  const x = inline(plain(xName));
  const y = inline(plain(yName));
  const level = fit.r2 >= 0.98 ? "high" : fit.r2 >= 0.9 ? "mid" : "low";
  const quality =
    level === "high"
      ? b("Các điểm nằm sát đường: quy luật rất rõ ràng.", "The points hug the line: the pattern is very clear.")
      : level === "mid"
        ? b("Khá khớp, nhưng nên đo thêm vài lần nữa để chắc chắn.", "A fairly good fit, but take a few more measurements to be sure.")
        : b("Chưa rõ quy luật. Hãy đo thêm và chỉ đổi MỘT đại lượng mỗi lần.", "No clear pattern yet. Take more data and change only ONE quantity at a time.");

  let sentence: B;
  if (fit.kind === "power") {
    const n = fit.b;
    const near = NICE.find((v) => Math.abs(n - v) <= 0.15);
    const factor = (2 ** n).toFixed(2);
    switch (near) {
      case 1:
        sentence = b(`${y} tỉ lệ thuận với ${x}: ${x} gấp đôi thì ${y} cũng gấp đôi.`, `${y} is directly proportional to ${x}: doubling ${x} doubles ${y}.`);
        break;
      case 2:
        sentence = b(`${x} gấp đôi thì ${y} gấp 4 lần.`, `Doubling ${x} makes ${y} four times as large.`);
        break;
      case 3:
        sentence = b(`${x} gấp đôi thì ${y} gấp 8 lần.`, `Doubling ${x} makes ${y} eight times as large.`);
        break;
      case -1:
        sentence = b(`${y} tỉ lệ nghịch với ${x}: ${x} gấp đôi thì ${y} giảm đi một nửa.`, `${y} is inversely proportional to ${x}: doubling ${x} halves ${y}.`);
        break;
      case -2:
        sentence = b(`${x} gấp đôi thì ${y} giảm còn một phần tư.`, `Doubling ${x} cuts ${y} to a quarter.`);
        break;
      case 0.5:
        sentence = b(`${x} phải gấp 4 lần thì ${y} mới gấp đôi (${y} tăng theo căn bậc hai của ${x}).`, `${x} must grow 4 times for ${y} to double (${y} grows with the square root of ${x}).`);
        break;
      case -0.5:
        sentence = b(`${x} gấp 4 lần thì ${y} giảm đi một nửa.`, `Making ${x} 4 times larger halves ${y}.`);
        break;
      case 0:
        sentence = b(`${y} gần như không phụ thuộc vào ${x}.`, `${y} hardly depends on ${x}.`);
        break;
      default:
        sentence = b(`${x} gấp đôi thì ${y} gấp khoảng ${factor} lần.`, `Doubling ${x} multiplies ${y} by about ${factor}.`);
    }
  } else {
    const spread = Math.abs(fit.a) * range.xMax;
    if (spread < 0.05 * Math.max(range.yMax, 1e-9)) {
      sentence = b(`${y} gần như không phụ thuộc vào ${x}.`, `${y} hardly depends on ${x}.`);
    } else if (Math.abs(fit.b) < 0.1 * range.yMax) {
      sentence =
        fit.a > 0
          ? b(`${y} tỉ lệ thuận với ${x}: ${x} gấp đôi thì ${y} cũng gấp đôi.`, `${y} is directly proportional to ${x}: doubling ${x} doubles ${y}.`)
          : b(`${x} càng lớn thì ${y} càng nhỏ.`, `The larger ${x} is, the smaller ${y} becomes.`);
    } else {
      const k = Math.abs(fit.a).toPrecision(2);
      sentence =
        fit.a > 0
          ? b(`${y} tăng đều: mỗi khi ${x} tăng 1 đơn vị thì ${y} tăng khoảng ${k}.`, `${y} rises steadily: each time ${x} goes up by 1 unit, ${y} rises by about ${k}.`)
          : b(`${y} giảm đều: mỗi khi ${x} tăng 1 đơn vị thì ${y} giảm khoảng ${k}.`, `${y} falls steadily: each time ${x} goes up by 1 unit, ${y} falls by about ${k}.`);
    }
  }
  return { sentence: b(cap(sentence.vi), cap(sentence.en)), quality, level };
}
