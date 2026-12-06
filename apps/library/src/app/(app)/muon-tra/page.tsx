import Link from "next/link";
import { ArrowDownToLine, ArrowUpFromLine, ClipboardList, Users } from "lucide-react";
import { requireManager } from "@/lib/auth";
import { Tabs } from "@/components/tabs";
import {
  btnPrimaryCls,
  btnSecondaryCls,
  Card,
  DispositionSelect,
  Field,
  inputCls,
  Notice,
  Op,
  textareaCls,
  Title,
} from "@/components/ui";

type SP = { mode?: string; borrower?: string; barcode?: string; ok?: string; error?: string };

export default async function CirculationPage({ searchParams }: { searchParams: Promise<SP> }) {
  await requireManager("/muon-tra");
  const sp = await searchParams;
  const mode = sp.mode === "checkin" ? "checkin" : "checkout";
  const borrower = String(sp.borrower ?? "").trim().slice(0, 100);
  const barcode = String(sp.barcode ?? "").trim().slice(0, 100);

  return (
    <div className="space-y-4">
      <Title
        description="Quét mã thẻ bạn đọc và mã vạch bản sao để lập phiếu mượn hoặc nhận trả sách nhanh."
        right={
          <Link href="/phieu-muon" className={btnSecondaryCls}>
            <ClipboardList className="size-4" />
            Danh sách phiếu mượn
          </Link>
        }
      >
        Quầy mượn / trả sách
      </Title>

      <Notice ok={sp.ok} error={sp.error} />

      <Tabs
        current={`/muon-tra?mode=${mode}`}
        items={[
          ["/muon-tra?mode=checkout", "Cho mượn sách"],
          ["/muon-tra?mode=checkin", "Nhận trả theo mã vạch"],
        ]}
      />

      {mode === "checkout" ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <Card title="Lập phiếu mượn mới" className="lg:col-span-2" mobile="flat">
            <Op op="checkout" returnTo="/phieu-muon/__ID__" errorTo="/muon-tra?mode=checkout" className="space-y-4">
              <Field label="Mã thẻ bạn đọc hoặc mã học sinh *">
                <input
                  name="borrower"
                  defaultValue={borrower}
                  placeholder="Quét hoặc nhập mã bạn đọc / mã học sinh..."
                  required
                  autoFocus
                  className={inputCls}
                />
              </Field>
              <Field label="Mã vạch bản sao (mỗi dòng hoặc dấu phẩy một mã) *">
                <textarea
                  name="barcodes"
                  rows={5}
                  defaultValue={barcode}
                  required
                  placeholder={"Quét lần lượt từng bản sao...\nTV-000101\nTV-000102"}
                  className={`${textareaCls} font-mono`}
                />
              </Field>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="Hạn trả tùy chỉnh (mặc định theo quy chế)">
                  <input name="dueOn" type="date" className={inputCls} />
                </Field>
                <Field label="Ghi chú phiếu mượn">
                  <input name="note" placeholder="Ghi chú nếu có..." className={inputCls} />
                </Field>
              </div>
              <div className="flex flex-wrap items-center gap-2 border-t pt-4">
                <button type="submit" className={btnPrimaryCls}>
                  <ArrowUpFromLine className="size-4" />
                  Lập phiếu mượn
                </button>
                <Link href="/ban-doc" className={btnSecondaryCls}>
                  <Users className="size-4" />
                  Tra bạn đọc
                </Link>
              </div>
            </Op>
          </Card>

          <Card title="Lưu ý nghiệp vụ">
            <ul className="space-y-2 text-xs leading-relaxed text-slate-600">
              <li>• Hệ thống tự động liên kết thẻ nếu học sinh đã có trong Danh bạ trường.</li>
              <li>• Thẻ đang bị khóa hoặc hết hạn sẽ bị từ chối lập phiếu.</li>
              <li>• Nếu quy chế bật chặn quá hạn, bạn đọc cần trả sách quá hạn trước khi mượn mới.</li>
              <li>• Đầu sách có người khác đặt trước đang chờ sẽ ưu tiên người đứng đầu hàng chờ.</li>
            </ul>
          </Card>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <Card title="Nhận trả theo mã vạch bản sao" className="lg:col-span-2" mobile="flat">
            <Op op="checkin" returnTo="/muon-tra?mode=checkin" errorTo="/muon-tra?mode=checkin" className="space-y-4">
              <Field label="Mã vạch bản sao *">
                <input
                  name="barcode"
                  defaultValue={barcode}
                  placeholder="Quét hoặc nhập mã vạch sách trả..."
                  required
                  autoFocus
                  className={`${inputCls} font-mono`}
                />
              </Field>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="Tình trạng khi nhận trả">
                  <DispositionSelect />
                </Field>
                <Field label="Ghi chú nhận trả">
                  <input name="note" placeholder="Tình trạng sách hoặc ghi chú đền bù..." className={inputCls} />
                </Field>
              </div>
              <div className="flex flex-wrap items-center gap-2 border-t pt-4">
                <button type="submit" className={btnPrimaryCls}>
                  <ArrowDownToLine className="size-4" />
                  Xác nhận nhận trả
                </button>
                <Link href="/phieu-muon?state=open" className={btnSecondaryCls}>
                  Xem phiếu đang mở
                </Link>
              </div>
            </Op>
          </Card>

          <Card title="Xử lý trả toàn phiếu">
            <p className="text-xs leading-relaxed text-slate-600">
              Khi cần trả cùng lúc nhiều cuốn trong một phiếu hoặc xem chi tiết từng cuốn, mở phiếu tại danh sách{" "}
              <Link href="/phieu-muon?state=open" className="font-medium text-orange-700 hover:underline">
                Phiếu mượn đang mở
              </Link>
              .
            </p>
          </Card>
        </div>
      )}
    </div>
  );
}
