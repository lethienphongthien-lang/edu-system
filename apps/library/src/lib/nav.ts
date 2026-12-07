import {
  ArrowLeftRight,
  BookMarked,
  BookOpen,
  ClipboardCheck,
  ClipboardList,
  FileBarChart,
  Layers,
  LayoutDashboard,
  Settings2,
  UserCog,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { Role } from "@/lib/auth";

export type NavItem = { href: string; label: string; icon: LucideIcon };
export type NavGroup = { title?: string; items: NavItem[] };

export const ROLE_LABEL: Record<Role, string> = {
  ADMIN: "Quản trị Thư viện",
  LIBRARIAN: "Thủ thư",
  READER: "Bạn đọc",
};

export function buildNav(role: Role, showLocalAccounts: boolean): NavGroup[] {
  if (role === "READER") {
    return [
      {
        items: [
          { href: "/", label: "Tổng quan", icon: LayoutDashboard },
          { href: "/dau-sach", label: "Đầu sách", icon: BookOpen },
          { href: "/phieu-muon", label: "Phiếu mượn của tôi", icon: ClipboardList },
          { href: "/dat-truoc", label: "Đặt trước của tôi", icon: BookMarked },
        ],
      },
    ];
  }

  return [
    {
      items: [{ href: "/", label: "Tổng quan", icon: LayoutDashboard }],
    },
    {
      title: "Lưu thông",
      items: [
        { href: "/muon-tra", label: "Mượn / trả sách", icon: ArrowLeftRight },
        { href: "/phieu-muon", label: "Phiếu mượn", icon: ClipboardList },
        { href: "/dat-truoc", label: "Đặt trước", icon: BookMarked },
      ],
    },
    {
      title: "Kho sách",
      items: [
        { href: "/dau-sach", label: "Đầu sách", icon: BookOpen },
        { href: "/ban-sao", label: "Bản sao", icon: Layers },
        { href: "/kiem-ke", label: "Kiểm kê", icon: ClipboardCheck },
      ],
    },
    {
      title: "Bạn đọc & Báo cáo",
      items: [
        { href: "/ban-doc", label: "Bạn đọc", icon: Users },
        { href: "/bao-cao", label: "Báo cáo", icon: FileBarChart },
      ],
    },
    {
      title: "Hệ thống",
      items: [
        { href: "/quy-che", label: "Quy chế", icon: Settings2 },
        ...(role === "ADMIN" && showLocalAccounts
          ? [{ href: "/quy-che/tai-khoan", label: "Tài khoản", icon: UserCog }]
          : []),
      ],
    },
  ];
}

export function buildMobileNav(role: Role): NavItem[] {
  if (role === "READER") {
    return [
      { href: "/", label: "Tổng quan", icon: LayoutDashboard },
      { href: "/dau-sach", label: "Đầu sách", icon: BookOpen },
      { href: "/phieu-muon", label: "Phiếu mượn", icon: ClipboardList },
      { href: "/dat-truoc", label: "Đặt trước", icon: BookMarked },
    ];
  }
  return [
    { href: "/", label: "Tổng quan", icon: LayoutDashboard },
    { href: "/muon-tra", label: "Mượn / trả", icon: ArrowLeftRight },
    { href: "/dau-sach", label: "Đầu sách", icon: BookOpen },
    { href: "/phieu-muon", label: "Phiếu mượn", icon: ClipboardList },
    { href: "/ban-doc", label: "Bạn đọc", icon: Users },
  ];
}

const SEGMENT_TITLES: Record<string, string> = {
  "phan-quyen": "Phân quyền",
  "dau-sach": "Đầu sách",
  "ban-sao": "Bản sao",
  "muon-tra": "Mượn / trả sách",
  "phieu-muon": "Phiếu mượn",
  "ban-doc": "Bạn đọc",
  "dat-truoc": "Đặt trước",
  "kiem-ke": "Kiểm kê",
  "bao-cao": "Báo cáo",
  "quy-che": "Quy chế",
  "tai-khoan": "Tài khoản",
  them: "Thêm mới",
  nhap: "Nhập kho",
  sua: "Chỉnh sửa",
};

export function titleOfSegment(segment: string, role: Role): string {
  if (role === "READER" && segment === "phieu-muon") return "Phiếu mượn của tôi";
  if (role === "READER" && segment === "dat-truoc") return "Đặt trước của tôi";
  return SEGMENT_TITLES[segment] ?? "Chi tiết";
}
