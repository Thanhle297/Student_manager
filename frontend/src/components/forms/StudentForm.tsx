import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { Select } from "../ui/Select";
import { useToast } from "../ui/Toast";
import { useOptions } from "../../hooks/useOptions";
import { parseError } from "../../services/api";
import { createStudent, updateStudent, type StudentPayload } from "../../services/students";
import type { Student } from "../../types";

const schema = z.object({
  student_code: z.string().trim().regex(/^\d{6,12}$/, "Mã sinh viên gồm 6 đến 12 chữ số"),
  full_name: z.string().trim().min(1, "Nhập họ tên"),
  dob: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Chọn ngày sinh")
    .refine((v) => new Date(v) < new Date(), "Ngày sinh phải trước hôm nay"),
  gender: z.string().min(1, "Chọn giới tính"),
  faculty: z.string().min(1, "Chọn khoa"),
  program_id: z.string().min(1, "Chọn chương trình đào tạo"),
  cohort: z.string().regex(/^K\d+$/, "Khóa học có dạng K74"),
  class_group: z.string().trim().min(1, "Nhập nhóm lớp"),
  class_admin: z.string().trim().min(1, "Nhập lớp hành chính"),
  status: z.enum(["ACTIVE", "GRADUATED"]),
  email: z.union([z.literal(""), z.email("Email chưa đúng định dạng")]),
  phone: z.string(),
  address: z.string(),
});
type FormValues = z.infer<typeof schema>;

interface Props {
  student?: Student;
  onDone: () => void;
  onCancel: () => void;
}

export function StudentForm({ student, onDone, onCancel }: Props) {
  const editing = !!student;
  const toast = useToast();
  const qc = useQueryClient();
  const { data: options } = useOptions();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      student_code: student?.student_code ?? "",
      full_name: student?.full_name ?? "",
      dob: student?.dob ?? "",
      gender: student?.gender ?? "",
      faculty: student?.faculty ?? "",
      program_id: student?.program_id ?? "",
      cohort: student?.cohort ?? "",
      class_group: student?.class_group ?? ("" as never),
      class_admin: student?.class_admin ?? "",
      status: student?.status ?? "ACTIVE",
      email: student?.contact?.email ?? "",
      phone: student?.contact?.phone ?? "",
      address: student?.contact?.address ?? "",
    },
  });

  const mutation = useMutation({
    mutationFn: (v: FormValues) => {
      const contact = Object.fromEntries(
        Object.entries({ email: v.email, phone: v.phone, address: v.address }).filter(([, x]) => x.trim() !== ""),
      );
      const base = {
        full_name: v.full_name,
        dob: v.dob,
        gender: v.gender,
        faculty: v.faculty,
        cohort: v.cohort,
        class_group: v.class_group,
        class_admin: v.class_admin,
        ...(Object.keys(contact).length ? { contact } : {}),
      };
      if (student) return updateStudent(student._id, { ...base, status: v.status });
      return createStudent({ ...base, student_code: v.student_code, program_id: v.program_id } as StudentPayload);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["students"] });
      qc.invalidateQueries({ queryKey: ["student"] });
      toast.success(editing ? "Đã lưu thay đổi" : "Đã thêm sinh viên");
      onDone();
    },
    onError: (e) => {
      const err = parseError(e);
      if (err.status === 409) return setError("student_code", { message: "Mã sinh viên đã tồn tại" });
      const known = Object.entries(err.fields).map(([k, m]) => [k.replace("contact.", ""), m] as const);
      known.forEach(([field, message]) => setError(field as keyof FormValues, { message }));
      if (!known.length) toast.error(err.message);
    },
  });

  return (
    <form onSubmit={handleSubmit((v) => mutation.mutate(v))} noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        {editing ? (
          <Input label="Mã sinh viên" disabled value={student?.student_code} readOnly />
        ) : (
          <Input label="Mã sinh viên" error={errors.student_code?.message} {...register("student_code")} />
        )}
        <Input label="Họ và tên" error={errors.full_name?.message} {...register("full_name")} />
        <Input label="Ngày sinh" type="date" error={errors.dob?.message} {...register("dob")} />
        <Select label="Giới tính" error={errors.gender?.message} {...register("gender")}>
          <option value="">Chọn</option>
          <option value="Nam">Nam</option>
          <option value="Nữ">Nữ</option>
        </Select>
        <Select label="Khoa" error={errors.faculty?.message} {...register("faculty")}>
          <option value="">Chọn</option>
          {options?.faculties.map((f) => (
            <option key={f}>{f}</option>
          ))}
        </Select>
        {editing ? (
          <Input label="Chương trình đào tạo" disabled value={student?.program_name} readOnly />
        ) : (
          <Select label="Chương trình đào tạo" error={errors.program_id?.message} {...register("program_id")}>
            <option value="">Chọn</option>
            {options?.programs.map((p) => (
              <option key={p.program_id} value={p.program_id}>
                {p.program_name}
              </option>
            ))}
          </Select>
        )}
        <Input label="Khóa" placeholder="K74" error={errors.cohort?.message} {...register("cohort")} />
        <Select label="Nhóm lớp" error={errors.class_group?.message} {...register("class_group")}>
          <option value="">Chọn</option>
          {options?.class_groups.map((g) => <option key={g}>{g}</option>)}
        </Select>
        <Input label="Lớp hành chính" placeholder="K74-A" error={errors.class_admin?.message} {...register("class_admin")} />
        {editing && (
          <Select label="Trạng thái" {...register("status")}>
            <option value="ACTIVE">Đang học</option>
            <option value="GRADUATED">Đã tốt nghiệp</option>
          </Select>
        )}
        <Input label="Email" type="email" error={errors.email?.message} {...register("email")} />
        <Input label="Số điện thoại" {...register("phone")} />
        <div className="sm:col-span-2">
          <Input label="Địa chỉ" {...register("address")} />
        </div>
      </div>
      <div className="mt-6 flex justify-end gap-2">
        <Button type="button" variant="secondary" onClick={onCancel}>
          Hủy
        </Button>
        <Button type="submit" loading={mutation.isPending}>
          {editing ? "Lưu thay đổi" : "Thêm sinh viên"}
        </Button>
      </div>
    </form>
  );
}
