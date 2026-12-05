/** Các đường dẫn mà tài khoản khách được dùng. Mọi nơi khác (Cổng quản lý) khách không vào được. */
export const GUEST_PATHS = ["/khach", "/tro-choi", "/on-thi-gplx", "/tu-van-tam-ly"] as const;

/** Nơi đưa khách tới sau khi đăng nhập/đăng ký: về trang khách muốn mở nếu hợp lệ, không thì về trang khách. */
export function guestNext(next: string | null | undefined): string {
  if (next && next.startsWith("/") && !next.startsWith("//") && GUEST_PATHS.some((p) => next === p || next.startsWith(p + "/") || next.startsWith(p + "?"))) return next;
  return "/khach";
}

/** Phân loại của thư tư vấn tâm lý trong bảng Feedback. */
export const COUNSELING = "TƯ VẤN TÂM LÝ";
