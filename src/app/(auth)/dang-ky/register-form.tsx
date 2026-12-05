"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { registerGuestSchema } from "@/lib/validation";
import { registerGuestAction } from "@/actions/guest";
import { Button } from "@/components/ui/button";
import { Field, Input, PasswordInput } from "@/components/ui/form";
import { Alert } from "@/components/ui/misc";

type Values = z.input<typeof registerGuestSchema>;

export function RegisterForm({ next }: { next: string }) {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [done, setDone] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Values>({ resolver: zodResolver(registerGuestSchema) });

  const onSubmit = handleSubmit(async (values) => {
    setError(undefined);
    const res = await registerGuestAction(values, next);
    if (!res.ok) return setError(res.error);
    setDone(true);
    router.replace(res.data?.next ?? "/khach");
    router.refresh();
  });

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate aria-busy={isSubmitting || done}>
      {error && <Alert>{error}</Alert>}
      <Field label="Tên hiển thị" error={errors.fullName?.message}><Input autoComplete="nickname" autoFocus {...register("fullName")} /></Field>
      <Field label="Tên đăng nhập" hint="Chữ thường không dấu, số, . _ - (3-30 ký tự)" error={errors.username?.message}><Input autoComplete="username" autoCapitalize="none" {...register("username")} /></Field>
      <Field label="Mật khẩu" hint="Tối thiểu 8 ký tự" error={errors.password?.message}><PasswordInput aria-label="Mật khẩu" autoComplete="new-password" {...register("password")} /></Field>
      <Field label="Nhập lại mật khẩu" error={errors.confirm?.message}><PasswordInput aria-label="Nhập lại mật khẩu" autoComplete="new-password" {...register("confirm")} /></Field>
      {/* Ô chống robot: người thật không nhìn thấy và không điền */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden"><label>Website<input tabIndex={-1} autoComplete="off" {...register("website")} /></label></div>
      <Button type="submit" loading={isSubmitting || done} className="w-full">{isSubmitting ? "Đang tạo tài khoản..." : done ? "Đang vào..." : "Đăng ký"}</Button>
    </form>
  );
}
