import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { Select } from "../ui/Select";
import { useToast } from "../ui/Toast";
import { useOptions } from "../../hooks/useOptions";
import { parseError } from "../../services/api";
import { createClass } from "../../services/classes";
import { listCourses } from "../../services/courses";

const schema = z.object({
  course_id: z.string().min(1, "Chọn học phần"),
  program_id: z.string().min(1, "Chọn chương trình đào tạo"),
  lecturer_id: z.string().regex(/^lec_\d+$/, "Mã giảng viên có dạng lec_0001"),
  semester: z.string().regex(/^\d{4}-\d$/, "Học kỳ có dạng 2025-2"),
  max_students: z.number({ error: "Nhập sĩ số tối đa" }).int("Sĩ số phải là số nguyên").min(1, "Tối thiểu 1").max(500, "Tối đa 500"),
  cohort: z.string().regex(/^K\d+$/, "Khóa học có dạng K74"),
  class_group: z.string().trim().min(1, "Nhập nhóm lớp"),
  class_admin: z.string().trim().min(1, "Nhập lớp hành chính"),
});
type FormValues = z.infer<typeof schema>;

export function ClassForm({ onDone, onCancel }: { onDone: () => void; onCancel: () => void }) {
  const toast = useToast();
  const qc = useQueryClient();
  const { data: options } = useOptions();
  const [formError, setFormError] = useState<string | null>(null);
  // Học phần đang hoạt động; backend giới hạn tối đa 100 dòng mỗi trang.
  const courses = useQuery({ queryKey: ["courses", "select"], queryFn: () => listCourses({ is_active: "true", limit: 100 }) });
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { class_group: "" as never } });

  const mutation = useMutation({
    mutationFn: createClass,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["classes"] });
      toast.success("Đã tạo lớp học phần");
      onDone();
    },
    onError: (e) => setFormError(parseError(e).message),
  });

  return (
    <form
      onSubmit={handleSubmit((v) => {
        setFormError(null);
        mutation.mutate(v);
      })}
      noValidate
    >
      {formError && <p role="alert" className="mb-4 rounded-sm bg-redink-soft px-3 py-2 text-sm text-redink">{formError}</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Select label="Học phần" error={errors.course_id?.message} {...register("course_id")}>
            <option value="">Chọn</option>
            {courses.data?.items.map((c) => <option key={c._id} value={c._id}>{c.course_code} – {c.course_name}</option>)}
          </Select>
        </div>
        <div className="sm:col-span-2">
          <Select label="Chương trình đào tạo" error={errors.program_id?.message} {...register("program_id")}>
            <option value="">Chọn</option>
            {options?.programs.map((p) => <option key={p.program_id} value={p.program_id}>{p.program_name}</option>)}
          </Select>
        </div>
        <Input label="Mã giảng viên" placeholder="lec_0001" error={errors.lecturer_id?.message} {...register("lecturer_id")} />
        <Input label="Học kỳ" placeholder="2025-2" error={errors.semester?.message} {...register("semester")} />
        <Input label="Sĩ số tối đa" type="number" error={errors.max_students?.message} {...register("max_students", { valueAsNumber: true })} />
        <Input label="Khóa" placeholder="K74" error={errors.cohort?.message} {...register("cohort")} />
        <Select label="Nhóm lớp" error={errors.class_group?.message} {...register("class_group")}>
          <option value="">Chọn</option>
          {options?.class_groups.map((g) => <option key={g}>{g}</option>)}
        </Select>
        <Input label="Lớp hành chính" placeholder="K74-A" error={errors.class_admin?.message} {...register("class_admin")} />
      </div>
      <div className="mt-6 flex justify-end gap-2">
        <Button type="button" variant="secondary" onClick={onCancel}>Hủy</Button>
        <Button type="submit" loading={mutation.isPending}>Tạo lớp học phần</Button>
      </div>
    </form>
  );
}
