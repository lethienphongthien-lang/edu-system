"use server";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { allowsLocalAccounts, canManage, libraryReturnTo, LoginError, readerFilter, requireViewer, signIn, signOut } from "@/lib/auth";
import {
  activity,
  BORROWER_KINDS,
  cancelHold,
  checkin,
  checkout,
  closeInventory,
  COPY_STATES,
  LibraryError,
  linkStudent,
  placeHold,
  renew,
  scanInventory,
  startInventory,
} from "@/lib/circulation";
import { rows, transaction } from "@/lib/db";
import { policyFields } from "@/lib/policy";

const text = (f: FormData, k: string, max = 240) => String(f.get(k) ?? "").trim().slice(0, max);
const required = (f: FormData, k: string, label: string, max?: number) => {
  const value = text(f, k, max);
  if (!value) throw new LibraryError(`Nhập ${label}.`);
  return value;
};
const number = (f: FormData, k: string, min: number, max: number) => {
  const input = text(f, k);
  const value = Number(input);
  if (!input || !Number.isInteger(value) || value < min || value > max) {
    throw new LibraryError(`Nhập số nguyên trong khoảng ${min}–${max}.`);
  }
  return value;
};
function date(f: FormData, key: string) {
  const value = text(f, key);
  if (!value) return null;
  const parsed = new Date(`${value}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
    throw new LibraryError("Ngày chưa hợp lệ.");
  }
  return value;
}
const optional = (f: FormData, key: string, max?: number) => text(f, key, max) || null;
const errorText = (e: unknown) =>
  e instanceof LibraryError
    ? e.message
    : (e as { code?: string }).code === "23505"
      ? "Mã đã sử dụng hoặc hồ sơ tương ứng đã tồn tại."
      : "Thao tác chưa hoàn tất. Vui lòng tải lại và thử lại.";

function buildTargetUrl(rawTarget: string, createdId: string | null, noticeKey: "ok" | "error", noticeText: string) {
  const substituted = createdId ? rawTarget.replace("__ID__", encodeURIComponent(createdId)) : rawTarget;
  const safePath = libraryReturnTo(substituted);
  const url = new URL(safePath, "https://library.invalid");
  url.searchParams.delete("ok");
  url.searchParams.delete("error");
  url.searchParams.set(noticeKey, noticeText.slice(0, 220));
  return url.pathname + url.search;
}

export async function loginAction(form: FormData) {
  const username = text(form, "username");
  const password = String(form.get("password") ?? "");
  const next = libraryReturnTo(text(form, "next", 600));
  let error = "";
  try {
    await signIn(username, password);
  } catch (e) {
    if (!(e instanceof LoginError)) console.error("library_login", { code: (e as { code?: string }).code });
    error = e instanceof LoginError ? e.message : errorText(e);
  }
  if (error) redirect(`/login?${new URLSearchParams({ error: error.slice(0, 180), next })}`);
  redirect(next);
}

export async function logoutAction() {
  await signOut();
  redirect("/login");
}

async function findBorrower(key: string) {
  const [registered] = await rows<{ id: string }>(
    'SELECT id FROM library."BorrowerView" WHERE id=$1 OR lower(code)=lower($1) LIMIT 1',
    [key],
  );
  if (registered) return registered.id;
  const [student] = await rows<{ id: string }>(
    'SELECT id FROM library."DirectoryStudent" WHERE id=$1 OR lower(code)=lower($1) LIMIT 1',
    [key],
  );
  if (student) return linkStudent(student.id);
  throw new LibraryError("Không tìm thấy mã bạn đọc hoặc mã học sinh.");
}

export async function mutate(form: FormData) {
  const viewer = await requireViewer();
  const op = text(form, "op");
  const returnTo = text(form, "returnTo", 600) || "/";
  const errorTo = text(form, "errorTo", 600) || returnTo;
  const readerAction = op === "hold" || op === "cancelHold" || op === "renew";
  const adminAction = op === "savePolicy" || op === "createAccount" || op === "toggleAccount";
  let message = "Đã lưu.";
  let error = "";
  let createdId: string | null = null;

  try {
    if ((!readerAction && !canManage(viewer)) || (adminAction && viewer.role !== "ADMIN")) {
      throw new LibraryError("Tài khoản chưa được cấp quyền cho thao tác này.");
    }
    switch (op) {
      case "saveTitle": {
        const id = optional(form, "id");
        const title = required(form, "title", "nhan đề");
        const published = optional(form, "publishYear") ? number(form, "publishYear", 1000, new Date().getFullYear() + 1) : null;
        const enteredIsbn = optional(form, "isbn");
        const isbn = enteredIsbn?.replace(/[\s-]/g, "").toUpperCase() ?? null;
        await transaction(async (tx) => {
          let savedIsbn = isbn;
          if (isbn && !/^(?:\d{9}[\dX]|\d{13})$/.test(isbn)) {
            const { rowCount } = await tx.query('SELECT id FROM library."LibraryBookTitle" WHERE id=$1 AND isbn=$2 FOR UPDATE', [id, enteredIsbn]);
            if (!rowCount) throw new LibraryError("ISBN gồm 10 hoặc 13 ký tự hợp lệ.");
            savedIsbn = enteredIsbn;
          }
          const fields = [
            optional(form, "code"),
            title,
            optional(form, "author"),
            optional(form, "publisher"),
            published,
            optional(form, "category"),
            optional(form, "shelfLocation"),
            optional(form, "description", 4000),
            savedIsbn,
            optional(form, "classification"),
            optional(form, "language"),
          ];
          const { rows: [saved] } = id
            ? await tx.query<{ id: string }>(
                `UPDATE library."LibraryBookTitle" SET code=$1,title=$2,author=$3,publisher=$4,"publishYear"=$5,category=$6,
                  "shelfLocation"=$7,description=$8,isbn=$9,classification=$10,language=$11,"updatedAt"=now() WHERE id=$12 RETURNING id`,
                [...fields, id],
              )
            : await tx.query<{ id: string }>(
                `INSERT INTO library."LibraryBookTitle" (code,title,author,publisher,"publishYear",category,"shelfLocation",description,isbn,classification,language)
                  VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id`,
                fields,
              );
          if (!saved) throw new LibraryError("Đầu sách không còn tồn tại.");
          createdId = saved.id;
          await activity(tx, viewer.id, id ? "CATALOG_EDIT" : "CATALOG_ADD", saved.id, title);
        });
        message = "Đã lưu đầu sách.";
        break;
      }
      case "deleteTitle": {
        const id = required(form, "id", "đầu sách");
        if (form.get("confirm") !== "on") throw new LibraryError("Xác nhận xóa đầu sách.");
        await transaction(async (tx) => {
          const { rows: [title] } = await tx.query<{ title: string }>('SELECT title FROM library."LibraryBookTitle" WHERE id=$1 FOR UPDATE', [id]);
          if (!title) throw new LibraryError("Đầu sách không còn tồn tại.");
          const { rowCount } = await tx.query(
            `DELETE FROM library."LibraryBookTitle" t WHERE id=$1
              AND NOT EXISTS (SELECT 1 FROM library."LibraryBookCopy" c WHERE c."bookTitleId"=t.id)
              AND NOT EXISTS (SELECT 1 FROM library."Hold" h WHERE h."bookTitleId"=t.id)`,
            [id],
          );
          if (!rowCount) throw new LibraryError("Đầu sách đã có bản sao hoặc lịch sử đặt trước.");
          await activity(tx, viewer.id, "CATALOG_DELETE", id, title.title);
        });
        message = "Đã xóa đầu sách.";
        break;
      }
      case "addCopies": {
        const titleId = required(form, "titleId", "đầu sách");
        const codes = required(form, "barcodes", "danh sách mã vạch", 12000)
          .split(/[\n,;]+/)
          .map((code) => code.trim())
          .filter(Boolean);
        if (codes.length > 100 || new Set(codes).size !== codes.length || codes.some((code) => code.length > 80)) {
          throw new LibraryError("Nhập tối đa 100 mã vạch khác nhau, mỗi mã tối đa 80 ký tự.");
        }
        const state = text(form, "status");
        if (!["AVAILABLE", "REFERENCE"].includes(state)) throw new LibraryError("Chọn trạng thái bản sao mới.");
        const price = optional(form, "cost") ? number(form, "cost", 0, 1_000_000_000) : null;
        await transaction(async (tx) => {
          const lock = await tx.query('SELECT id FROM library."LibraryBookTitle" WHERE id=$1 FOR UPDATE', [titleId]);
          if (!lock.rowCount) throw new LibraryError("Đầu sách không còn tồn tại.");
          await tx.query(
            `INSERT INTO library."LibraryBookCopy" ("bookTitleId","copyCode",status,"acquiredOn","acquisitionSource","acquisitionCost",condition)
              SELECT $1,unnest($2::text[]),$3::library."BookCopyStatus",$4,$5,$6,$7`,
            [titleId, codes, state, date(form, "acquiredOn"), optional(form, "source"), price, optional(form, "condition")],
          );
          await tx.query(
            'UPDATE library."LibraryBookTitle" SET "totalCopies"=(SELECT count(*) FROM library."LibraryBookCopy" WHERE "bookTitleId"=$1), "updatedAt"=now() WHERE id=$1',
            [titleId],
          );
          await activity(tx, viewer.id, "ACCESSION", titleId, `${codes.length} bản sao`);
        });
        message = `Đã nhập kho ${codes.length} bản sao.`;
        break;
      }
      case "copyState": {
        const id = required(form, "id", "bản sao");
        const status = text(form, "status");
        if (!COPY_STATES.some((s) => s === status) || status === "BORROWED") {
          throw new LibraryError("Trạng thái bản sao chưa hợp lệ.");
        }
        await transaction(async (tx) => {
          const update = await tx.query(
            `UPDATE library."LibraryBookCopy" SET status=$2::library."BookCopyStatus", condition=$3
              WHERE id=$1 AND status<>'BORROWED'`,
            [id, status, optional(form, "condition")],
          );
          if (!update.rowCount) throw new LibraryError("Hãy nhận trả sách trước khi đổi trạng thái bản sao đang mượn.");
          await activity(tx, viewer.id, "COPY_STATE", id, status);
        });
        message = "Đã cập nhật trạng thái bản sao.";
        break;
      }
      case "saveBorrower": {
        const id = optional(form, "id");
        const kind = text(form, "kind");
        if (!BORROWER_KINDS.some((k) => k === kind)) throw new LibraryError("Nhóm bạn đọc chưa hợp lệ.");
        await transaction(async (tx) => {
          const expires = date(form, "expiresOn");
          const active = form.get("active") === "on";
          let saved: { id: string } | undefined;
          if (id) {
            ({ rows: [saved] } = await tx.query<{ id: string }>(
              `UPDATE library."Borrower" SET kind=$2,"expiresOn"=$3,active=$4,
                "fullName"=CASE WHEN "studentId" IS NULL THEN coalesce($5,"fullName") ELSE NULL END,
                "cardCode"=CASE WHEN "studentId" IS NULL THEN coalesce($6,"cardCode") ELSE NULL END,
                "classLabel"=CASE WHEN "studentId" IS NULL THEN $7 ELSE NULL END WHERE id=$1 RETURNING id`,
              [id, kind, expires, active, optional(form, "fullName"), optional(form, "cardCode"), optional(form, "classLabel")],
            ));
          } else {
            ({ rows: [saved] } = await tx.query<{ id: string }>(
              `INSERT INTO library."Borrower" ("fullName","cardCode","classLabel",kind,"expiresOn",active)
                VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
              [required(form, "fullName", "họ tên"), required(form, "cardCode", "mã thẻ"), optional(form, "classLabel"), kind, expires, active],
            ));
          }
          if (!saved) throw new LibraryError("Bạn đọc không còn tồn tại.");
          createdId = saved.id;
          await activity(tx, viewer.id, id ? "BORROWER_EDIT" : "BORROWER_ADD", saved.id);
        });
        message = id ? "Đã cập nhật thẻ bạn đọc." : "Đã cấp thẻ bạn đọc mới.";
        break;
      }
      case "linkStudent": {
        const id = await linkStudent(required(form, "studentId", "học sinh"));
        createdId = id;
        await transaction((tx) => activity(tx, viewer.id, "BORROWER_LINK", id));
        message = "Đã cấp thẻ theo Danh bạ.";
        break;
      }
      case "checkout": {
        const borrowerId = await findBorrower(required(form, "borrower", "mã bạn đọc"));
        const barcodes = required(form, "barcodes", "mã vạch", 12000)
          .split(/[\n,;]+/)
          .map((code) => code.trim())
          .filter(Boolean);
        const loan = await checkout(
          { borrowerId, barcodes, dueOn: date(form, "dueOn") ?? undefined, note: optional(form, "note") ?? undefined },
          viewer.id,
        );
        createdId = loan.id;
        message = `Đã lập ${loan.loanCode}.`;
        break;
      }
      case "checkin": {
        const disposition = text(form, "disposition");
        if (disposition !== "AVAILABLE" && disposition !== "LOST" && disposition !== "DAMAGED") {
          throw new LibraryError("Chọn tình trạng nhận trả.");
        }
        const barcode = optional(form, "barcode") ?? undefined;
        const loanId = optional(form, "loanId") ?? undefined;
        const numberReturned = await checkin(
          { loanId, barcode, disposition, note: optional(form, "note") ?? undefined },
          viewer.id,
        );
        let holdNote = "";
        if (disposition === "AVAILABLE") {
          const [waiting] = barcode
            ? await rows<{ cnt: number }>(
                `SELECT count(*)::int AS cnt FROM library."Hold" h
                  JOIN library."LibraryBookCopy" c ON c."bookTitleId"=h."bookTitleId"
                  WHERE c."copyCode"=$1 AND h.status='WAITING' AND (h."expiresAt" IS NULL OR h."expiresAt">now())`,
                [barcode],
              )
            : loanId
              ? await rows<{ cnt: number }>(
                  `SELECT count(*)::int AS cnt FROM library."Hold" h
                    JOIN library."LibraryBookCopy" c ON c."bookTitleId"=h."bookTitleId"
                    JOIN library."LibraryLoanItem" i ON i."bookCopyId"=c.id
                    WHERE i."loanId"=$1 AND h.status='WAITING' AND (h."expiresAt" IS NULL OR h."expiresAt">now())`,
                  [loanId],
                )
              : [];
          if (waiting && waiting.cnt > 0) {
            holdNote = ` Lưu ý: có ${waiting.cnt} lượt đặt trước đang chờ, vui lòng giữ sách tại quầy.`;
          }
        }
        message = `Đã xử lý ${numberReturned} bản sao.${holdNote}`;
        break;
      }
      case "renew":
        await renew(required(form, "id", "phiếu mượn"), viewer.id, canManage(viewer) ? undefined : readerFilter(viewer));
        message = "Đã gia hạn phiếu mượn.";
        break;
      case "hold": {
        const borrowerId = canManage(viewer)
          ? await findBorrower(required(form, "borrower", "mã bạn đọc"))
          : viewer.borrowerId ?? (viewer.studentId ? await linkStudent(viewer.studentId) : null);
        if (!borrowerId) throw new LibraryError("Bạn đọc chưa được cấp thẻ.");
        await placeHold(borrowerId, required(form, "titleId", "đầu sách"), viewer.id);
        message = "Đã thêm lượt đặt trước.";
        break;
      }
      case "cancelHold":
        if (form.get("confirm") !== "on") throw new LibraryError("Xác nhận hủy lượt đặt.");
        await cancelHold(required(form, "id", "lượt đặt"), viewer.id, canManage(viewer) ? undefined : readerFilter(viewer));
        message = "Đã hủy lượt đặt trước.";
        break;
      case "startInventory": {
        const sessionId = await startInventory(required(form, "label", "tên đợt kiểm kê"), viewer.id);
        createdId = sessionId;
        message = "Đã mở đợt kiểm kê.";
        break;
      }
      case "scanInventory":
        await scanInventory(required(form, "id", "đợt kiểm kê"), required(form, "barcode", "mã vạch"), viewer.id);
        message = "Đã ghi nhận mã vạch.";
        break;
      case "closeInventory":
        if (form.get("confirm") !== "on") throw new LibraryError("Xác nhận đóng đợt kiểm kê.");
        await closeInventory(required(form, "id", "đợt kiểm kê"), viewer.id);
        message = "Đã đóng đợt kiểm kê.";
        break;
      case "savePolicy": {
        const kind = text(form, "kind");
        if (!BORROWER_KINDS.some((k) => k === kind)) throw new LibraryError("Nhóm bạn đọc chưa hợp lệ.");
        await transaction(async (tx) => {
          await tx.query(
            `UPDATE library."Policy" SET "maxBooks"=$2,"loanDays"=$3,"renewalDays"=$4,"maxRenewals"=$5,"holdDays"=$6,"blockOverdue"=$7 WHERE kind=$1`,
            [
              kind,
              ...policyFields.map(({ key, min, max }) => number(form, key, min, max)),
              form.get("blockOverdue") === "on",
            ],
          );
          await activity(tx, viewer.id, "POLICY", kind);
        });
        message = "Đã lưu quy chế.";
        break;
      }
      case "createAccount": {
        if (!(await allowsLocalAccounts())) throw new LibraryError("Tài khoản dùng chung được cấp trong EduConnect.");
        const username = required(form, "username", "tên đăng nhập").toLowerCase();
        const role = text(form, "role");
        const password = String(form.get("password") ?? "");
        if (!/^[\w.-]{3,80}$/.test(username) || password.length < 12 || Buffer.byteLength(password) > 72 || !["LIBRARIAN", "READER"].includes(role)) {
          throw new LibraryError("Kiểm tra tên đăng nhập, vai trò và mật khẩu từ 12 ký tự.");
        }
        const borrowerId = role === "READER" ? await findBorrower(required(form, "borrower", "mã bạn đọc")) : null;
        const hash = await bcrypt.hash(password, 12);
        await transaction(async (tx) => {
          const { rows: [a] } = await tx.query<{ id: string }>(
            `INSERT INTO library."LocalAccount" (username,"passwordHash","fullName",role,"borrowerId")
              VALUES ($1,$2,$3,$4,$5) RETURNING id`,
            [username, hash, required(form, "fullName", "họ tên"), role, borrowerId],
          );
          createdId = a.id;
          await activity(tx, viewer.id, "ACCOUNT_ADD", a.id, role);
        });
        message = "Đã tạo tài khoản.";
        break;
      }
      case "toggleAccount": {
        if (!(await allowsLocalAccounts())) throw new LibraryError("Tài khoản dùng chung được quản lý trong EduConnect.");
        const id = required(form, "id", "tài khoản");
        const state = text(form, "state");
        if (state !== "active" && state !== "disabled") throw new LibraryError("Chọn trạng thái tài khoản.");
        if (id === viewer.id) throw new LibraryError("Không thể tự khóa tài khoản đang đăng nhập.");
        await transaction(async (tx) => {
          const { rows: [account] } = await tx.query<{ role: string; active: boolean }>(
            'SELECT role,active FROM library."LocalAccount" WHERE id=$1 FOR UPDATE', [id],
          );
          if (!account) throw new LibraryError("Tài khoản không tồn tại.");
          if (account.role === "ADMIN") throw new LibraryError("Thao tác này dành cho tài khoản thủ thư và bạn đọc.");
          const active = state === "active";
          if (account.active === active) return;
          await tx.query('UPDATE library."LocalAccount" SET active=$2 WHERE id=$1', [id, active]);
          if (!active) await tx.query('DELETE FROM library."LocalSession" WHERE "accountId"=$1', [id]);
          await activity(tx, viewer.id, "ACCOUNT_TOGGLE", id, active ? "ACTIVE" : "DISABLED");
        });
        message = "Đã cập nhật trạng thái tài khoản.";
        break;
      }
      default:
        throw new LibraryError("Thao tác không hợp lệ.");
    }
  } catch (e) {
    if (!(e instanceof LibraryError) && (e as { code?: string }).code !== "23505") {
      console.error("library_operation", { op, code: (e as { code?: string }).code, name: (e as { name?: string }).name });
    }
    error = errorText(e);
  }

  if (error) {
    redirect(buildTargetUrl(errorTo, null, "error", error));
  }
  redirect(buildTargetUrl(returnTo, createdId, "ok", message));
}
