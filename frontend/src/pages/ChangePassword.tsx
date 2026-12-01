import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { useToast } from "../components/ui/Toast";
import { parseError } from "../services/api";
import { changePassword } from "../services/auth";

const schema = z
  .object({
    old_password: z.string().min(1, "Nhập mật khẩu hiện tại"),
    new_password: z.string().min(8, "Mật khẩu mới tối thiểu 8 ký tự"),
    confirm: z.string(),
  })
  .refine((v) => v.new_password === v.confirm, { path: ["confirm"], message: "Mật khẩu nhập lại chưa khớp" });
type FormValues = z.infer<typeof schema>;

export function ChangePassword() {
  const toast = useToast();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  const onSubmit = async (v: FormValues) => {
    try {
      await changePassword(v.old_password, v.new_password);
      toast.success("Đã đổi mật khẩu");
      reset();
    } catch (e) {
      const err = parseError(e);
      if (err.status === 400 && Object.keys(err.fields).length === 0) setError("old_password", { message: err.message });
      else toast.error(err.message);
    }
  };

  return (
    <section>
      <h1 className="text-3xl font-semibold">Đổi mật khẩu</h1>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 max-w-sm space-y-5">
        <Input label="Mật khẩu hiện tại" type="password" autoComplete="current-password" error={errors.old_password?.message} {...register("old_password")} />
        <Input label="Mật khẩu mới" type="password" autoComplete="new-password" error={errors.new_password?.message} {...register("new_password")} />
        <Input label="Nhập lại mật khẩu mới" type="password" autoComplete="new-password" error={errors.confirm?.message} {...register("confirm")} />
        <Button type="submit" loading={isSubmitting}>
          Lưu mật khẩu
        </Button>
      </form>
    </section>
  );
}
