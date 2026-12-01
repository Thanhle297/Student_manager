import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { useAuth } from "../hooks/useAuth";
import { parseError } from "../services/api";

const schema = z.object({
  username: z.string().trim().min(1, "Nhập email hoặc tên đăng nhập"),
  password: z.string().min(1, "Nhập mật khẩu"),
});
type FormValues = z.infer<typeof schema>;

const GRADES = ["A", "B+", "B", "C+", "C", "D+", "D", "F"];

export function Login() {
  const { user, signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  const from = (location.state as { from?: { pathname: string; search?: string } } | null)?.from;
  if (user) return <Navigate to="/" replace />;

  const onSubmit = async (values: FormValues) => {
    setFormError(null);
    try {
      await signIn(values.username, values.password);
      navigate(from ? `${from.pathname}${from.search ?? ""}` : "/", { replace: true });
    } catch (e) {
      setFormError(parseError(e).message);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <section className="flex flex-col justify-center px-6 py-12 sm:px-12 lg:px-20">
        <h1 className="font-serif text-6xl font-semibold leading-none text-bluink sm:text-8xl">Sổ điểm</h1>
        <p className="mt-5 max-w-md text-lg text-ink/80">
          Quản lý dữ liệu học tập và kết quả học tập của sinh viên Trường Đại học Sư phạm Hà Nội.
        </p>
        <ul className="mt-10 flex flex-wrap gap-2" aria-hidden>
          {GRADES.map((g, i) => (
            <li
              key={g}
              style={{ animationDelay: `${200 + i * 90}ms` }}
              className={`stamp-in flex size-14 items-center justify-center rounded-sm border-2 font-serif text-2xl font-semibold ${
                g === "F" ? "border-redink text-redink" : "border-bluink/70 text-bluink"
              }`}
            >
              {g}
            </li>
          ))}
        </ul>
      </section>

      <section className="flex items-center px-4 pb-12 sm:px-12 lg:px-16 lg:pb-0">
        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="margin-rule-left w-full max-w-md bg-sheet py-8 pl-10 pr-8 shadow-sm"
        >
          <h2 className="text-3xl font-semibold">Đăng nhập</h2>
          {formError && (
            <p role="alert" className="mt-4 rounded-sm bg-redink-soft px-3 py-2 text-sm text-redink">
              {formError}
            </p>
          )}
          <div className="mt-6 space-y-5">
            <Input
              label="Email hoặc tên đăng nhập"
              autoComplete="username"
              error={errors.username?.message}
              {...register("username")}
            />
            <Input
              label="Mật khẩu"
              type="password"
              autoComplete="current-password"
              error={errors.password?.message}
              {...register("password")}
            />
          </div>
          <Button type="submit" loading={isSubmitting} className="mt-8 w-full">
            Đăng nhập
          </Button>
        </form>
      </section>
    </div>
  );
}
