"use client";
/** Đọc transcript bằng giọng của trình duyệt (không cần file audio). */
export function speak(text: string, onEnd?: () => void, lang = "en-US") {
  if (typeof speechSynthesis === "undefined") return onEnd?.();
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang; u.rate = 0.95;
  u.onend = u.onerror = () => onEnd?.();
  speechSynthesis.speak(u);
}
export const stopSpeak = () => typeof speechSynthesis !== "undefined" && speechSynthesis.cancel();
