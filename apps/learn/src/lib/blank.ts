/** Mục trống để bắt đầu soạn. Không dùng "use client" để cả trang server lẫn client đều gọi được. */
type Kind = "quiz" | "writing" | "speaking" | "flashcards";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Item = Record<string, any>;

export const uid = () => Math.random().toString(36).slice(2, 10);
export const blankItem = (kind: Kind): Item => ({
  quiz: { title: "", tag: "", passage: "", speech: { lang: "en-US", text: "" }, questions: [{ id: uid(), q: "", options: ["", "", "", ""], answer: 0, explain: "" }] },
  writing: { title: "", prompt: "", minWords: 120, minutes: 20, tips: [] },
  speaking: { title: "", prompt: "", prepSeconds: 30, speakSeconds: 60, points: [] },
  flashcards: { front: "", back: "", hint: "", example: "" },
}[kind]);
