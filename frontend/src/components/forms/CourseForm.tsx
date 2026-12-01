import { useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { Select } from "../ui/Select";
import { useToast } from "../ui/Toast";
import { useOptions } from "../../hooks/useOptions";
import { parseError } from "../../services/api";
import { createCourse, updateCourse } from "../../services/courses";
import type { Course } from "../../types";
import { COURSE_TYPE_LABEL } from "../../utils/format";

const score = (msg: string) => z.number({ error: msg }).min(0, msg).max(10, msg);
const WEIGHT_TOLERANCE = 0.001; // khớp isValidWeights ở backend

const schema = z
  .object({
    course_code: z.string().trim().min(1, "Nhập mã học phần"),
    course_name: z.string().trim().min(1, "Nhập tên học phần"),
    credits: z.number({ error: "Nhập số tín chỉ" }).int("Tín chỉ phải là số nguyên").min(0, "Tín chỉ không âm").max(20, "Tối đa 20 tín chỉ"),
    knowledge_block: z.string().min(1, "Chọn khối kiến thức"),
    course_type: z.enum(["COMPULSORY", "ELECTIVE", "CONDITIONAL"]),
    is_counted_in_gpa: z.boolean(),
    faculty: z.string().min(1, "Chọn khoa"),
    applicable_classes: z.array(z.string()).min(1, "Chọn ít nhất một nhóm lớp"),
    major_codes: z.string(),
    prerequisites: z.string(),
    grading_policy: z
      .array(
        z.object({
          type: z.string().trim().min(1, "Nhập mã thành phần"),
          label: z.string().trim().min(1, "Nhập tên thành phần"),
          weight: z.number({ error: "Nhập trọng số" }).min(0, "Từ 0 đến 1").max(1, "Từ 0 đến 1"),
        }),
      )
      .min(1, "Cần ít nhất một thành phần điểm"),
    min_attendance: score("Nhập điểm từ 0 đến 10"),
    min_midterm: score("Nhập điểm từ 0 đến 10"),
    min_passing_score_10: score("Nhập điểm từ 0 đến 10"),
  })
  .refine((v) => Math.abs(v.grading_policy.reduce((s, g) => s + g.weight, 0) - 1) <= WEIGHT_TOLERANCE, {
    path: ["grading_policy"],
    message: "Tổng trọng số các thành phần điểm phải bằng 1,0",
  });
type FormValues = z.infer<typeof schema>;

const splitList = (s: string) => s.split(",").map((x) => x.trim()).filter(Boolean);

export function CourseForm({ course, onDone, onCancel }: { course?: Course; onDone: () => void; onCancel: () => void }) {
  const toast = useToast();
  const qc = useQueryClient();
  const { data: options } = useOptions();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    control,
    watch,
    setError,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      course_code: course?.course_code ?? "",
      course_name: course?.course_name ?? "",
      credits: course?.credits ?? 3,
      knowledge_block: course?.knowledge_block ?? "",
      course_type: course?.course_type ?? "COMPULSORY",
      is_counted_in_gpa: course?.is_counted_in_gpa ?? true,
      faculty: course?.faculty ?? "",
      applicable_classes: course?.applicable_classes ?? ["A", "K", "E"],
      major_codes: course?.major_codes.join(", ") ?? "",
      prerequisites: course?.prerequisites.join(", ") ?? "",
      grading_policy: course?.grading_policy ?? [
        { type: "attendance", label: "Chuyên cần", weight: 0.1 },
        { type: "midterm", label: "Kiểm tra bộ phận", weight: 0.3 },
        { type: "final", label: "Thi kết thúc học phần", weight: 0.6 },
      ],
      min_attendance: course?.exam_eligibility_rules.min_attendance ?? 5,
      min_midterm: course?.exam_eligibility_rules.min_midterm ?? 3,
      min_passing_score_10: course?.exam_eligibility_rules.min_passing_score_10 ?? 4,
    },
  });
  const { fields, append, remove } = useFieldArray({ control, name: "grading_policy" });
  const total = (watch("grading_policy") ?? []).reduce((s, g) => s + (Number.isFinite(g?.weight) ? g.weight : 0), 0);
  const totalOk = Math.abs(total - 1) <= WEIGHT_TOLERANCE;

  const mutation = useMutation({
    mutationFn: (v: FormValues) => {
      const payload = {
        course_code: v.course_code,
        course_name: v.course_name,
        credits: v.credits,
        knowledge_block: v.knowledge_block,
        course_type: v.course_type,
        is_counted_in_gpa: v.is_counted_in_gpa,
        faculty: v.faculty,
        applicable_classes: v.applicable_classes,
        major_codes: splitList(v.major_codes),
        prerequisites: splitList(v.prerequisites),
        grading_policy: v.grading_policy,
        exam_eligibility_rules: {
          min_attendance: v.min_attendance,
          min_midterm: v.min_midterm,
          min_passing_score_10: v.min_passing_score_10,
        },
      };
      return course ? updateCourse(course._id, payload) : createCourse(payload);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["courses"] });
      toast.success(course ? "Đã lưu học phần" : "Đã thêm học phần");
      onDone();
    },
    onError: (e) => {
      const err = parseError(e);
      if (err.status === 409) setError("course_code", { message: err.message });
      else setFormError(err.message); // 422 (tổng trọng số) và các lỗi nghiệp vụ khác hiện đầu form
    },
  });

  // Lỗi cấp mảng (tổng trọng số) nằm ở chính trường hoặc ở `root`, tùy phiên bản resolver.
  const policyErrors = errors.grading_policy as { message?: string; root?: { message?: string } } | undefined;
  const policyError = policyErrors?.message ?? policyErrors?.root?.message;

  return (
    <form
      onSubmit={handleSubmit((v) => {
        setFormError(null);
        mutation.mutate(v);
      })}
      noValidate
    >
      {formError && (
        <p role="alert" className="mb-4 rounded-sm bg-redink-soft px-3 py-2 text-sm text-redink">
          {formError}
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Mã học phần" error={errors.course_code?.message} {...register("course_code")} />
        <Input label="Tên học phần" error={errors.course_name?.message} {...register("course_name")} />
        <Input label="Số tín chỉ" type="number" error={errors.credits?.message} {...register("credits", { valueAsNumber: true })} />
        <Select label="Khoa" error={errors.faculty?.message} {...register("faculty")}>
          <option value="">Chọn</option>
          {options?.faculties.map((f) => <option key={f}>{f}</option>)}
        </Select>
        <Select label="Khối kiến thức" error={errors.knowledge_block?.message} {...register("knowledge_block")}>
          <option value="">Chọn</option>
          {options?.knowledge_blocks.map((k) => <option key={k}>{k}</option>)}
        </Select>
        <Select label="Loại học phần" {...register("course_type")}>
          {Object.entries(COURSE_TYPE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </Select>
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium">Áp dụng cho nhóm lớp</legend>
          <div className="flex gap-4 py-2">
            {["A", "K", "E"].map((g) => (
              <label key={g} className="flex items-center gap-2 text-sm">
                <input type="checkbox" value={g} className="size-4 accent-bluink" {...register("applicable_classes")} /> {g}
              </label>
            ))}
          </div>
          {errors.applicable_classes && <p className="text-sm text-redink">{errors.applicable_classes.message}</p>}
        </fieldset>
        <label className="flex items-center gap-2 self-end pb-3 text-sm">
          <input type="checkbox" className="size-4 accent-bluink" {...register("is_counted_in_gpa")} /> Tính vào GPA
        </label>
        <Input label="Mã ngành áp dụng (cách nhau bằng dấu phẩy)" {...register("major_codes")} />
        <Input label="Học phần tiên quyết (cách nhau bằng dấu phẩy)" {...register("prerequisites")} />
      </div>

      <fieldset className="mt-6">
        <legend className="mb-2 flex w-full items-baseline justify-between text-sm font-medium">
          <span>Thành phần điểm</span>
          <span className={totalOk ? "text-pass" : "font-semibold text-redink"}>Tổng trọng số: {total.toLocaleString("vi-VN", { maximumFractionDigits: 3 })}</span>
        </legend>
        <div className="space-y-3">
          {fields.map((field, i) => (
            <div key={field.id} className="grid grid-cols-[1fr_1fr_5.5rem_auto] items-start gap-2">
              <Input label="Mã" error={errors.grading_policy?.[i]?.type?.message} {...register(`grading_policy.${i}.type`)} />
              <Input label="Tên hiển thị" error={errors.grading_policy?.[i]?.label?.message} {...register(`grading_policy.${i}.label`)} />
              <Input label="Trọng số" type="number" step="0.05" error={errors.grading_policy?.[i]?.weight?.message} {...register(`grading_policy.${i}.weight`, { valueAsNumber: true })} />
              <Button type="button" variant="ghost" className="mt-7" disabled={fields.length === 1} onClick={() => remove(i)} aria-label="Bớt thành phần điểm">
                Bớt
              </Button>
            </div>
          ))}
        </div>
        {policyError && <p role="alert" className="mt-2 text-sm text-redink">{policyError}</p>}
        <Button type="button" variant="secondary" className="mt-3" onClick={() => append({ type: "", label: "", weight: 0 })}>
          Thêm thành phần điểm
        </Button>
      </fieldset>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <Input label="Điểm chuyên cần tối thiểu" type="number" step="0.1" error={errors.min_attendance?.message} {...register("min_attendance", { valueAsNumber: true })} />
        <Input label="Điểm bộ phận tối thiểu" type="number" step="0.1" error={errors.min_midterm?.message} {...register("min_midterm", { valueAsNumber: true })} />
        <Input label="Điểm đạt tối thiểu" type="number" step="0.1" error={errors.min_passing_score_10?.message} {...register("min_passing_score_10", { valueAsNumber: true })} />
      </div>

      <div className="mt-6 flex justify-end gap-2">
        <Button type="button" variant="secondary" onClick={onCancel}>Hủy</Button>
        <Button type="submit" loading={mutation.isPending}>{course ? "Lưu học phần" : "Thêm học phần"}</Button>
      </div>
    </form>
  );
}
