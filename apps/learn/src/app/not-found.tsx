import Link from "next/link";
import { Page } from "@/components/Page";
import { Empty } from "@/components/ui";

export default function NotFound() {
  return (
    <Page title="Không tìm thấy trang">
      <Empty title="Đường dẫn này không còn khả dụng" action={<Link className="vx-btn" href="/">Về trang chủ</Link>} />
    </Page>
  );
}
