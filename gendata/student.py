import argparse
import datetime
import hashlib
import json
import os
import random
from pathlib import Path
from faker import Faker

fake = Faker("vi_VN")

COHORTS = ["K69", "K70", "K71", "K72", "K73", "K74", "K75", "K76"]
GRADUATED_COHORTS = {"K69", "K70", "K71", "K72"}
CLASS_SUFFIXES = ["A", "K", "E"]

# Đầu mã sinh viên 3 chữ số theo từng khóa (tổng MSV gồm 9 chữ số: 3 số đầu + 6 số thứ tự)
COHORT_MSV_PREFIX = {
    "K69": "695",
    "K70": "705",
    "K71": "715",
    "K72": "725",
    "K73": "735",
    "K74": "745",
    "K75": "755",
    "K76": "765",
}

# Chương trình & mã ngành đào tạo thuộc Khoa CNTT - Trường ĐHSPHN
PROGRAMS_CATALOG = [
    {
        "program_id": "prog_7140210_vn",
        "major_code": "7140210",
        "major_name": "Sư phạm Tin học",
        "program_name": "Cử nhân Sư phạm Tin học",
        "track": "Chuẩn",
        "language": "Tiếng Việt",
        "required_credits": 136,
        "default_suffix": "A",
    },
    {
        "program_id": "prog_7140210_en",
        "major_code": "7140210",
        "major_name": "Sư phạm Tin học - dạy bằng Tiếng Anh",
        "program_name": "Cử nhân Sư phạm Tin học - dạy bằng Tiếng Anh",
        "track": "Dạy bằng Tiếng Anh",
        "language": "Tiếng Anh",
        "required_credits": 136,
        "default_suffix": "K",
    },
    {
        "program_id": "prog_7480201_cntt",
        "major_code": "7480201",
        "major_name": "Công nghệ thông tin",
        "program_name": "Cử nhân Công nghệ thông tin",
        "track": "Công nghệ phần mềm / Khoa học dữ liệu",
        "language": "Tiếng Việt",
        "required_credits": 125,
        "default_suffix": "E",
    },
]

# Lớp A: Sư phạm Tin học (chuẩn) | Lớp K: Sư phạm Tin học - dạy bằng Tiếng Anh | Lớp E: Công nghệ thông tin
CLASS_SUFFIX_MAP = {
    "A": {
        "program_id": "prog_7140210_vn",
        "major_code": "7140210",
        "major_name": "Sư phạm Tin học",
        "program_name": "Cử nhân Sư phạm Tin học",
        "language": "Tiếng Việt",
        "required_credits": 136,
    },
    "K": {
        "program_id": "prog_7140210_en",
        "major_code": "7140210",
        "major_name": "Sư phạm Tin học - dạy bằng Tiếng Anh",
        "program_name": "Cử nhân Sư phạm Tin học - dạy bằng Tiếng Anh",
        "language": "Tiếng Anh",
        "required_credits": 136,
    },
    "E": {
        "program_id": "prog_7480201_cntt",
        "major_code": "7480201",
        "major_name": "Công nghệ thông tin",
        "program_name": "Cử nhân Công nghệ thông tin",
        "language": "Tiếng Việt",
        "required_credits": 125,
    },
}

ATTENDANCE_LEVELS = [0.0, 5.0, 10.0]


def hash_password_demo(plain: str) -> str:
    """Tạo chuỗi băm mẫu cho tài khoản thử nghiệm."""
    return hashlib.sha256(plain.encode("utf-8")).hexdigest()


def score_10_to_grade_4_and_letter(score_10: float) -> tuple[float, str]:
    """
    Quy đổi điểm học phần hệ 10 (đã làm tròn 1 chữ số thập phân)
    sang điểm hệ 4 và điểm chữ theo Quy chế đào tạo ĐHSPHN (Điều 22, 23).
    """
    if score_10 >= 8.5:
        return 4.0, "A"
    if score_10 >= 7.8:
        return 3.5, "B+"
    if score_10 >= 7.0:
        return 3.0, "B"
    if score_10 >= 6.3:
        return 2.5, "C+"
    if score_10 >= 5.5:
        return 2.0, "C"
    if score_10 >= 4.8:
        return 1.5, "D+"
    if score_10 >= 4.0:
        return 1.0, "D"
    return 0.0, "F"


def infer_year_level_by_credits(credits_earned: int, cohort: str, required_credits: int = 130) -> int | str:
    """
    Xếp hạng năm đào tạo theo tín chỉ tích lũy (Điều 14 Quy chế ĐHSPHN):
    - Năm 1: < 35 TC
    - Năm 2: 35 đến < 70 TC
    - Năm 3: 70 đến < 105 TC
    - Năm 4: >= 105 TC
    """
    if cohort in GRADUATED_COHORTS and credits_earned >= required_credits:
        return "Đã tốt nghiệp"
    if credits_earned < 35:
        return 1
    if credits_earned < 70:
        return 2
    if credits_earned < 105:
        return 3
    return 4


def cumulative_gpa_warning_threshold(year_level: int | str) -> float:
    """Ngưỡng GPA tích lũy xét cảnh báo học tập theo năm đào tạo (Điều 16.1a)."""
    if year_level == 1:
        return 1.20
    if year_level == 2:
        return 1.40
    if year_level == 3:
        return 1.60
    return 1.80  # Năm thứ 4, các năm tiếp theo và cuối khóa


def generate_programs() -> list[dict]:
    """Trả về danh sách các chương trình đào tạo / mã ngành của Khoa CNTT."""
    return PROGRAMS_CATALOG


def generate_courses() -> list[dict]:
    """
    Sinh danh mục học phần từ khung CTĐT CNTT (7480201) và Sư phạm Tin học (7140210),
    bao gồm Khối học vấn chung, Khối học vấn chung nhóm ngành KHTN,
    Khối năng lực sư phạm và Khối học vấn chuyên ngành.
    """
    catalog = [
        # --- I. KHỐI HỌC VẤN CHUNG: GDTC & GDQP-AN ---
        ("PHYE 150", "Giáo dục thể chất 1", 1, "Khối học vấn chung", "CONDITIONAL", False, ["7140210", "7480201"], []),
        ("PHYE 151", "Giáo dục thể chất 2", 1, "Khối học vấn chung", "CONDITIONAL", False, ["7140210", "7480201"], ["PHYE 150"]),
        ("PHYE 250", "Giáo dục thể chất 3", 1, "Khối học vấn chung", "CONDITIONAL", False, ["7140210", "7480201"], ["PHYE 151"]),
        ("PHYE 251", "Giáo dục thể chất 4", 1, "Khối học vấn chung", "CONDITIONAL", False, ["7140210", "7480201"], ["PHYE 250"]),
        ("DEFE 105", "Đường lối Quốc phòng và An ninh của Đảng Cộng sản Việt Nam", 4, "Khối học vấn chung", "CONDITIONAL", False, ["7140210", "7480201"], []),
        ("DEFE 106", "Công tác quốc phòng và an ninh", 2, "Khối học vấn chung", "CONDITIONAL", False, ["7140210", "7480201"], []),
        ("DEFE 205", "Quân sự chung", 2, "Khối học vấn chung", "CONDITIONAL", False, ["7140210", "7480201"], []),
        ("DEFE 206", "Kĩ thuật chiến đấu bộ binh và chiến thuật", 4, "Khối học vấn chung", "CONDITIONAL", False, ["7140210", "7480201"], []),

        # --- I. KHỐI HỌC VẤN CHUNG: LÝ LUẬN CHÍNH TRỊ, NGOẠI NGỮ & KỸ NĂNG CHUNG ---
        ("PSYC 101", "Tâm lí giáo dục học", 4, "Khối học vấn chung", "COMPULSORY", True, ["7140210", "7480201"], []),
        ("MATH 137", "Thống kê xã hội học", 2, "Khối học vấn chung", "COMPULSORY", True, ["7140210", "7480201"], []),
        ("PHIS 105", "Triết học Mác - Lênin", 3, "Khối học vấn chung", "COMPULSORY", True, ["7140210", "7480201"], []),
        ("POLI 104", "Kinh tế chính trị Mác - Lênin", 2, "Khối học vấn chung", "COMPULSORY", True, ["7140210", "7480201"], []),
        ("POLI 106", "Chủ nghĩa xã hội khoa học", 2, "Khối học vấn chung", "COMPULSORY", True, ["7140210", "7480201"], ["PHIS 105", "POLI 104"]),
        ("POLI 202", "Tư tưởng Hồ Chí Minh", 2, "Khối học vấn chung", "COMPULSORY", True, ["7140210", "7480201"], ["PHIS 105", "POLI 106"]),
        ("POLI 204", "Lịch sử Đảng Cộng sản Việt Nam", 2, "Khối học vấn chung", "COMPULSORY", True, ["7140210", "7480201"], []),
        ("ENGL 104", "Tiếng Anh 1", 3, "Khối học vấn chung", "COMPULSORY", True, ["7140210", "7480201"], []),
        ("ENGL 106", "Tiếng Anh 2", 3, "Khối học vấn chung", "COMPULSORY", True, ["7140210", "7480201"], ["ENGL 104"]),
        ("COMM 106", "Tiếng Việt thực hành", 2, "Khối học vấn chung", "ELECTIVE", True, ["7140210", "7480201"], []),
        ("COMP 103", "Tin học đại cương", 2, "Khối học vấn chung", "ELECTIVE", True, ["7140210", "7480201"], []),
        ("COMM 107", "Nghệ thuật đại cương", 2, "Khối học vấn chung", "ELECTIVE", True, ["7140210", "7480201"], []),

        # --- II. KHỐI HỌC VẤN CHUNG NHÓM NGÀNH KHOA HỌC TỰ NHIÊN ---
        ("COMM 104", "Nhập môn Khoa học tự nhiên và Công nghệ", 3, "Khối học vấn chung nhóm ngành KHTN", "COMPULSORY", True, ["7140210", "7480201"], []),
        ("COMP 106", "Nhập môn Khoa học máy tính", 2, "Khối học vấn chung nhóm ngành KHTN", "COMPULSORY", True, ["7140210", "7480201"], []),
        ("MATH 160", "Nhập môn Lí thuyết ma trận", 2, "Khối học vấn chung nhóm ngành KHTN", "COMPULSORY", True, ["7140210", "7480201"], []),
        ("MATH 159", "Phép tính vi tích phân hàm một biến", 3, "Khối học vấn chung nhóm ngành KHTN", "COMPULSORY", True, ["7140210", "7480201"], []),

        # --- III. KHỐI ĐÀO TẠO & RÈN LUYỆN NĂNG LỰC SƯ PHẠM (Ngành Sư phạm Tin học - 7140210) ---
        ("PSYC 102", "Giáo dục học", 3, "Khối năng lực sư phạm", "COMPULSORY", True, ["7140210"], ["PSYC 101"]),
        ("COMM 201", "Lí luận dạy học", 2, "Khối năng lực sư phạm", "COMPULSORY", True, ["7140210"], ["PSYC 101"]),
        ("PSYC 104", "Giao tiếp sư phạm", 2, "Khối năng lực sư phạm", "COMPULSORY", True, ["7140210"], ["PSYC 102"]),
        ("COMM 001", "Rèn luyện nghiệp vụ sư phạm thường xuyên", 3, "Khối năng lực sư phạm", "COMPULSORY", True, ["7140210"], []),
        ("COMM 003", "Đánh giá trong giáo dục", 2, "Khối năng lực sư phạm", "COMPULSORY", True, ["7140210"], ["PSYC 102", "COMM 201"]),
        ("COOM 301", "Thực hành kĩ năng giáo dục", 2, "Khối năng lực sư phạm", "COMPULSORY", True, ["7140210"], ["PSYC 102"]),
        ("COMM 004", "Phát triển chương trình nhà trường", 2, "Khối năng lực sư phạm", "COMPULSORY", True, ["7140210"], ["PSYC 102"]),
        ("COMP 245", "Thực hành dạy học tại trường sư phạm", 3, "Khối năng lực sư phạm", "COMPULSORY", True, ["7140210"], ["COMP 249"]),
        ("COMP 246-B", "Lí luận dạy học phát triển năng lực môn Tin học", 4, "Khối năng lực sư phạm", "COMPULSORY", True, ["7140210"], ["COMM 201"]),
        ("COMP 248", "Xây dựng kế hoạch dạy học môn Tin học", 3, "Khối năng lực sư phạm", "COMPULSORY", True, ["7140210"], ["COMP 246-B"]),
        ("COMP 249", "Tổ chức dạy học môn Tin học", 3, "Khối năng lực sư phạm", "COMPULSORY", True, ["7140210"], ["COMP 248"]),
        ("COMM 013", "Thực tập sư phạm I", 3, "Khối năng lực sư phạm", "COMPULSORY", True, ["7140210"], ["COMP 245"]),
        ("COMM 014", "Thực tập sư phạm II", 3, "Khối năng lực sư phạm", "COMPULSORY", True, ["7140210"], ["COMM 013"]),

        # --- IV. KHỐI HỌC VẤN CHUYÊN NGÀNH CNTT & SƯ PHẠM TIN HỌC ---
        ("COMP 122", "Toán rời rạc", 3, "Khối học vấn chuyên ngành", "COMPULSORY", True, ["7480201"], []),
        ("COMP 250", "Toán rời rạc", 3, "Khối học vấn chuyên ngành", "COMPULSORY", True, ["7140210"], []),
        ("COMP 211", "Cơ sở dữ liệu", 3, "Khối học vấn chuyên ngành", "COMPULSORY", True, ["7480201"], []),
        ("COMP 236", "Cơ sở dữ liệu", 3, "Khối học vấn chuyên ngành", "COMPULSORY", True, ["7140210"], []),
        ("COMP 270", "Hệ quản trị Cơ sở dữ liệu", 3, "Khối học vấn chuyên ngành", "COMPULSORY", True, ["7480201"], ["COMP 271"]),
        ("COMP 292", "Hệ quản trị cơ sở dữ liệu", 3, "Khối học vấn chuyên ngành", "COMPULSORY", True, ["7140210"], ["COMP 236"]),
        ("COMP 267", "Lập trình hướng đối tượng", 4, "Khối học vấn chuyên ngành", "COMPULSORY", True, ["7480201"], ["COMP 106"]),
        ("COMP 272", "Lập trình ứng dụng với Java", 3, "Khối học vấn chuyên ngành", "COMPULSORY", True, ["7480201"], ["COMP 267"]),
        ("COMP 235", "Kĩ thuật lập trình", 3, "Khối học vấn chuyên ngành", "COMPULSORY", True, ["7140210"], ["COMP 106"]),
        ("COMP 294", "Lập trình nâng cao", 4, "Khối học vấn chuyên ngành", "COMPULSORY", True, ["7140210"], ["COMP 106", "COMP 235"]),
        ("COMP 271", "Cấu trúc dữ liệu và giải thuật", 4, "Khối học vấn chuyên ngành", "COMPULSORY", True, ["7480201"], ["COMP 267"]),
        ("COMP 293", "Cấu trúc dữ liệu và giải thuật", 4, "Khối học vấn chuyên ngành", "COMPULSORY", True, ["7140210"], ["COMP 235"]),
        ("COMP 262", "Kiến trúc máy tính", 3, "Khối học vấn chuyên ngành", "COMPULSORY", True, ["7480201"], ["COMP 106"]),
        ("COMP 237", "Kiến trúc và bảo trì máy tính", 4, "Khối học vấn chuyên ngành", "COMPULSORY", True, ["7140210"], []),
        ("COMP 240", "Nguyên lí hệ điều hành", 3, "Khối học vấn chuyên ngành", "COMPULSORY", True, ["7140210", "7480201"], []),
        ("COMP 273", "Mạng máy tính", 3, "Khối học vấn chuyên ngành", "COMPULSORY", True, ["7480201"], ["COMP 262"]),
        ("COMP 243", "Mạng máy tính", 4, "Khối học vấn chuyên ngành", "COMPULSORY", True, ["7140210"], ["COMP 237"]),
        ("COMP 303", "Quản trị mạng", 3, "Khối học vấn chuyên ngành", "COMPULSORY", True, ["7480201"], ["COMP 273"]),
        ("COMP 304", "Nhập môn An toàn thông tin", 2, "Khối học vấn chuyên ngành", "COMPULSORY", True, ["7480201"], ["COMP 103", "COMP 273"]),
        ("COMP 268", "Bảo mật mạng máy tính", 2, "Khối học vấn chuyên ngành", "ELECTIVE", True, ["7140210"], ["COMP 243"]),
        ("COMP 300", "Nhập môn Công nghệ phần mềm", 3, "Khối học vấn chuyên ngành", "COMPULSORY", True, ["7480201"], []),
        ("COMP 301", "Phân tích thiết kế hệ thống", 3, "Khối học vấn chuyên ngành", "COMPULSORY", True, ["7480201"], ["COMP 211"]),
        ("COMP 251", "Phân tích và thiết kế hệ thống thông tin", 3, "Khối học vấn chuyên ngành", "COMPULSORY", True, ["7140210"], ["COMP 236", "COMP 235"]),
        ("COMP 275", "Nền tảng phát triển web", 3, "Khối học vấn chuyên ngành", "COMPULSORY", True, ["7480201"], []),
        ("COMP 307", "Công nghệ web", 3, "Khối học vấn chuyên ngành", "ELECTIVE", True, ["7480201"], ["COMP 275"]),
        ("COMP 306", "Phát triển phần mềm cho thiết bị di động", 3, "Khối học vấn chuyên ngành", "ELECTIVE", True, ["7480201"], ["COMP 267"]),
        ("COMP 257", "Phát triển phần mềm trên thiết bị di động", 3, "Khối học vấn chuyên ngành", "ELECTIVE", True, ["7140210"], ["COMP 235", "COMP 294"]),
        ("COMP 261", "Trí tuệ nhân tạo", 3, "Khối học vấn chuyên ngành", "COMPULSORY", True, ["7140210", "7480201"], []),
        ("COMP 358", "Dữ liệu lớn (BigData)", 3, "Khối học vấn chuyên ngành", "ELECTIVE", True, ["7480201"], []),
        ("COMP 246", "Khai phá dữ liệu", 3, "Khối học vấn chuyên ngành", "ELECTIVE", True, ["7140210", "7480201"], ["COMP 235", "COMP 293"]),
        ("COMP 370", "Lập trình nâng cao (Python)", 3, "Khối học vấn chuyên ngành", "ELECTIVE", True, ["7480201"], ["COMP 106"]),
        ("COMP 373", "Học máy", 3, "Khối học vấn chuyên ngành", "ELECTIVE", True, ["7480201"], []),
        ("COMP 361", "Lập trình trực quan C#", 3, "Khối học vấn chuyên ngành", "ELECTIVE", True, ["7480201"], ["COMP 267"]),
        ("COMP 362", "Kiểm thử và đảm bảo chất lượng phần mềm", 3, "Khối học vấn chuyên ngành", "ELECTIVE", True, ["7480201"], ["COMP 301"]),
        ("COMP 252", "Ứng dụng công nghệ thông tin trong dạy học", 4, "Khối học vấn chuyên ngành", "COMPULSORY", True, ["7140210"], ["COMP 246-B"]),
    ]

    now_iso = datetime.datetime.now(datetime.timezone.utc).isoformat()
    courses = []
    for idx, (code, name, credits, block, ctype, in_gpa, major_codes, prereqs) in enumerate(catalog, start=1):
        applicable_classes = []
        if "7140210" in major_codes:
            applicable_classes.extend(["A", "K"])
        if "7480201" in major_codes:
            applicable_classes.append("E")

        courses.append({
            "_id": f"course_{idx:04d}",
            "course_code": code,
            "course_name": name,
            "credits": credits,
            "knowledge_block": block,
            "course_type": ctype,
            "is_counted_in_gpa": in_gpa,
            "faculty": "Công nghệ Thông tin",
            "major_codes": major_codes,
            "applicable_classes": applicable_classes,
            "grading_policy": [
                {"type": "attendance", "label": "Chuyên cần", "weight": 0.1},
                {"type": "midterm", "label": "Kiểm tra bộ phận", "weight": 0.3},
                {"type": "final", "label": "Thi kết thúc học phần", "weight": 0.6},
            ],
            "exam_eligibility_rules": {
                "min_attendance": 5.0,
                "min_midterm": 3.0,
                "min_passing_score_10": 4.0,
            },
            "prerequisites": prereqs,
            "is_active": True,
            "created_at": now_iso,
        })
    return courses


def generate_lecturers(count: int = 12) -> list[dict]:
    """Sinh danh sách giảng viên."""
    lecturers = []
    for i in range(1, count + 1):
        lecturers.append({
            "lecturer_id": f"lec_{i:04d}",
            "lecturer_code": f"GV2026{i:03d}",
            "full_name": f"TS. {fake.name()}",
            "faculty": "Công nghệ Thông tin",
            "email": f"gv{i:03d}@hnue.edu.vn",
        })
    return lecturers


def generate_students(count: int) -> list[dict]:
    """
    Sinh danh sách sinh viên các khóa K69..K76:
    - MSV gồm đúng 9 chữ số: 3 chữ số đầu theo khóa (695, 705, 715, 725, 735, 745, 755, 765) + 6 chữ số thứ tự.
    - Lớp K (Sư phạm Tin học - dạy bằng Tiếng Anh, mã ngành 7140210): mỗi khóa có từ 15-25 sinh viên.
    - Lớp A (Sư phạm Tin học chuẩn, 7140210) và Lớp E (CNTT, 7480201): chia phần sĩ số còn lại.
    """
    now_iso = datetime.datetime.now(datetime.timezone.utc).isoformat()
    students = []

    cohort_slots: list[tuple[str, str]] = []
    base_per_cohort = count // len(COHORTS)
    remainder = count % len(COHORTS)

    for idx, cohort in enumerate(COHORTS):
        total_in_cohort = base_per_cohort + (1 if idx < remainder else 0)
        if total_in_cohort >= 35:
            k_count = random.randint(15, 25)
        else:
            k_count = min(25, max(15, total_in_cohort // 3))

        remaining_ae = max(0, total_in_cohort - k_count)
        a_count = remaining_ae // 2
        e_count = remaining_ae - a_count

        slots = [("K", k_count), ("A", a_count), ("E", e_count)]
        for suffix, num in slots:
            cohort_slots.extend([(cohort, suffix)] * num)

    cohort_seq_counter: dict[str, int] = {c: 0 for c in COHORTS}

    for i, (cohort, suffix) in enumerate(cohort_slots, start=1):
        cohort_seq_counter[cohort] += 1
        seq_in_cohort = cohort_seq_counter[cohort]
        msv_prefix = COHORT_MSV_PREFIX[cohort]
        student_code = f"{msv_prefix}{seq_in_cohort:06d}"

        prog_info = CLASS_SUFFIX_MAP[suffix]
        program_id = prog_info["program_id"]
        major_code = prog_info["major_code"]
        major_name = prog_info["major_name"]
        program_name = prog_info["program_name"]
        language = prog_info["language"]
        required_credits = prog_info["required_credits"]
        class_admin = f"{cohort}-{suffix}"

        if cohort in GRADUATED_COHORTS:
            is_delayed = random.random() < 0.08
            status = "ACTIVE" if is_delayed else "GRADUATED"
            graduated_on_time = not is_delayed
        else:
            status = "ACTIVE"
            graduated_on_time = None

        full_name = fake.name()

        if status == "GRADUATED":
            credits_earned = required_credits
            gpa_4 = round(random.uniform(2.00, 3.95), 2)
        else:
            cohort_num = int(cohort[1:])
            diff = cohort_num - 73
            ref_year = 4 - diff
            if ref_year >= 4 or cohort in GRADUATED_COHORTS:
                credits_earned = random.choice([105, 114, 124])
            elif ref_year == 3:
                credits_earned = random.choice([70, 82, 96])
            elif ref_year == 2:
                credits_earned = random.choice([35, 48, 62])
            else:
                credits_earned = random.choice([12, 20, 30])
            gpa_4 = round(random.uniform(1.05, 3.90), 2)

        year_level = infer_year_level_by_credits(credits_earned, cohort, required_credits)
        gpa_10 = round(min(10.0, gpa_4 * 2.5), 1)
        warning_level = 1 if (status == "ACTIVE" and gpa_4 < cumulative_gpa_warning_threshold(year_level)) else 0

        students.append({
            "_id": f"stu_{i:06d}",
            "student_code": student_code,
            "full_name": full_name,
            "dob": fake.date_between(start_date="-25y", end_date="-18y").isoformat(),
            "gender": random.choice(["Nam", "Nữ"]),
            "faculty": "Công nghệ Thông tin",
            "program_id": program_id,
            "program_name": program_name,
            "language": language,
            "major_code": major_code,
            "major": major_name,
            "cohort": cohort,
            "class_group": suffix,
            "class_admin": class_admin,
            "year_level": year_level,
            "status": status,
            "graduated_on_time": graduated_on_time,
            "contact": {
                "email": f"{student_code}@hnue.edu.vn",
                "phone": fake.phone_number(),
                "address": fake.city(),
            },
            "academic_summary": {
                "cumulative_gpa_4": gpa_4,
                "cumulative_gpa_10": gpa_10,
                "credits_earned": credits_earned,
                "required_credits": required_credits,
                "warning_level": warning_level,
            },
            "created_at": now_iso,
            "updated_at": now_iso,
        })
    return students


def generate_classes(courses: list[dict], lecturers: list[dict], total_classes: int = 96) -> list[dict]:
    """Sinh lớp học phần phủ đều các khóa K69..K76 và các lớp A, K (sĩ số 15-25), E."""
    semesters = ["2023-2", "2024-1", "2024-2", "2025-1", "2025-2", "2026-1"]
    now_iso = datetime.datetime.now(datetime.timezone.utc).isoformat()
    classes = []

    for i in range(1, total_classes + 1):
        cohort = COHORTS[(i - 1) % len(COHORTS)]
        suffix = CLASS_SUFFIXES[((i - 1) // len(COHORTS)) % len(CLASS_SUFFIXES)]
        prog_info = CLASS_SUFFIX_MAP[suffix]

        major_code = prog_info["major_code"]
        major_name = prog_info["major_name"]
        program_name = prog_info["program_name"]
        language = prog_info["language"]
        class_admin = f"{cohort}-{suffix}"

        eligible_courses = [c for c in courses if major_code in c.get("major_codes", [])]
        cs = random.choice(eligible_courses if eligible_courses else courses)
        lec = random.choice(lecturers)
        semester = random.choice(semesters)

        if suffix == "K":
            max_students = 25
            enrolled_count = random.randint(15, 25)
        else:
            max_students = random.choice([45, 60, 80])
            enrolled_count = random.randint(25, max_students)

        clean_code = cs["course_code"].replace(" ", "").replace("-", "")

        classes.append({
            "_id": f"cls_{i:05d}",
            "class_code": f"{clean_code}-{class_admin}-{semester.replace('-', '')}-L{i:02d}",
            "course_id": cs["_id"],
            "course_code": cs["course_code"],
            "course_name": cs["course_name"],
            "knowledge_block": cs["knowledge_block"],
            "cohort": cohort,
            "class_group": suffix,
            "class_admin": class_admin,
            "program_name": program_name,
            "language": language,
            "major_code": major_code,
            "major": major_name,
            "lecturer_id": lec["lecturer_id"],
            "semester": semester,
            "max_students": max_students,
            "enrolled_count": enrolled_count,
            "is_locked": semester in ("2023-2", "2024-1", "2024-2", "2025-1"),
            "created_at": now_iso,
        })
    return classes


def generate_users(students: list[dict], lecturers: list[dict]) -> list[dict]:
    """Sinh tài khoản người dùng (ADMIN, LECTURER, STUDENT)."""
    now_iso = datetime.datetime.now(datetime.timezone.utc).isoformat()
    default_hash = hash_password_demo("HNUE@2026")
    users = [
        {
            "_id": "usr_admin_001",
            "username": "admin_cntt",
            "email": "admin@hnue.edu.vn",
            "password_hash": default_hash,
            "role": "ADMIN",
            "linked_profile_id": None,
            "is_active": True,
            "created_at": now_iso,
        }
    ]

    for idx, lec in enumerate(lecturers, start=1):
        users.append({
            "_id": f"usr_lec_{idx:04d}",
            "username": lec["lecturer_code"].lower(),
            "email": lec["email"],
            "password_hash": default_hash,
            "role": "LECTURER",
            "linked_profile_id": lec["lecturer_id"],
            "is_active": True,
            "created_at": now_iso,
        })

    for idx, st in enumerate(students, start=1):
        users.append({
            "_id": f"usr_stu_{idx:06d}",
            "username": st["student_code"],
            "email": st["contact"]["email"],
            "password_hash": default_hash,
            "role": "STUDENT",
            "linked_profile_id": st["_id"],
            "is_active": st["status"] == "ACTIVE",
            "created_at": now_iso,
        })

    return users


def generate_enrollments_logs_and_warnings(
    students: list[dict],
    courses: list[dict],
    classes: list[dict],
    total_enrollments: int,
) -> tuple[list[dict], list[dict], list[dict]]:
    """
    Sinh bảng điểm, nhật ký học tập và danh sách cảnh báo học vụ theo Quy chế ĐHSPHN.
    """
    event_types = ["ATTENDANCE_RECORDED", "ASSIGNMENT_SUBMITTED", "GRADE_UPDATED", "MATERIAL_VIEWED"]
    course_map = {c["_id"]: c for c in courses}
    enrollments = []
    logs = []
    student_sem_stats: dict[tuple[str, str], dict] = {}
    student_failed_credits: dict[str, int] = {}

    # Mỗi sinh viên chỉ đăng ký mỗi học phần đúng 1 lần (attempt = 1), nên cặp
    # (student_id, course_id) là duy nhất -> đảm bảo unique index
    # {student_id, semester, course_id, attempt} có thể tạo được.
    classes_by_admin: dict[str, list[dict]] = {}
    for c in classes:
        classes_by_admin.setdefault(c["class_admin"], []).append(c)

    def build_class_pool(st: dict) -> list[dict]:
        """Danh sách lớp còn có thể đăng ký của sinh viên: mỗi học phần chỉ 1 lớp, thứ tự ngẫu nhiên."""
        candidates = list(classes_by_admin.get(st["class_admin"]) or classes)
        random.shuffle(candidates)
        seen_courses: set[str] = set()
        pool = []
        for c in candidates:
            if c["course_id"] not in seen_courses:
                seen_courses.add(c["course_id"])
                pool.append(c)
        return pool

    student_pools = {st["_id"]: build_class_pool(st) for st in students}
    active_students = [st for st in students if student_pools[st["_id"]]]

    for i in range(1, total_enrollments + 1):
        if not active_students:
            print(
                f"[CẢNH BÁO] Mọi sinh viên đã đăng ký hết các học phần có thể; "
                f"chỉ sinh được {i - 1}/{total_enrollments} bản ghi bảng điểm. "
                f"Hãy tăng --classes hoặc giảm --enrollments."
            )
            break
        pos = random.randrange(len(active_students))
        st = active_students[pos]
        pool = student_pools[st["_id"]]
        cls = pool.pop()
        if not pool:  # hết lớp khả dụng -> loại khỏi danh sách sinh viên còn có thể chọn
            active_students[pos] = active_students[-1]
            active_students.pop()
        cs = course_map[cls["course_id"]]
        semester = cls["semester"]

        s_att = float(random.choices(ATTENDANCE_LEVELS, weights=[0.03, 0.17, 0.80], k=1)[0])
        s_mid = round(min(10.0, max(0.0, random.gauss(7.5, 1.4))), 1)
        s_fin = round(min(10.0, max(0.0, random.gauss(6.9, 1.7))), 1)

        is_exam_banned = (s_att < 5.0) or (s_mid < 3.0)

        if is_exam_banned:
            final_10 = 0.0
            final_4 = 0.0
            letter_grade = "F"
            status = "BANNED"
        else:
            raw_10 = s_att * 0.1 + s_mid * 0.3 + s_fin * 0.6
            final_10 = round(min(10.0, max(0.0, raw_10)), 1)
            final_4, letter_grade = score_10_to_grade_4_and_letter(final_10)
            status = "PASSED" if final_10 >= 4.0 else "FAILED"

        ts_iso = fake.date_time_between(start_date="-180d", end_date="now", tzinfo=datetime.timezone.utc).isoformat()

        enrollments.append({
            "_id": f"enr_{i:07d}",
            "student_id": st["_id"],
            "student_snapshot": {
                "student_code": st["student_code"],
                "full_name": st["full_name"],
                "faculty": st["faculty"],
                "program_name": st["program_name"],
                "language": st["language"],
                "major_code": st["major_code"],
                "major": st["major"],
                "cohort": st["cohort"],
                "class_admin": st["class_admin"],
            },
            "course_id": cs["_id"],
            "course_snapshot": {
                "course_code": cs["course_code"],
                "course_name": cs["course_name"],
                "credits": cs["credits"],
                "knowledge_block": cs["knowledge_block"],
                "is_counted_in_gpa": cs["is_counted_in_gpa"],
            },
            "class_id": cls["_id"],
            "semester": semester,
            "attempt": 1,
            "is_exam_banned": is_exam_banned,
            "grade_components": [
                {"type": "attendance", "score": s_att, "weight": 0.1},
                {"type": "midterm", "score": s_mid, "weight": 0.3},
                {"type": "final", "score": 0.0 if is_exam_banned else s_fin, "weight": 0.6},
            ],
            "final_score_10": final_10,
            "final_score_4": final_4,
            "letter_grade": letter_grade,
            "result_status": status,
            "graded_by": cls["lecturer_id"],
            "updated_at": ts_iso,
        })

        ev_type = random.choice(event_types)
        logs.append({
            "_id": f"log_{i:07d}",
            "student_id": st["_id"],
            "class_id": cls["_id"],
            "semester": semester,
            "event_type": ev_type,
            "metadata": {
                "course_code": cs["course_code"],
                "knowledge_block": cs["knowledge_block"],
                "major_code": st["major_code"],
                "language": st["language"],
                "class_admin": st["class_admin"],
                "final_score_10": final_10,
                "letter_grade": letter_grade,
                "result_status": status,
                "actor_role": "LECTURER" if ev_type == "GRADE_UPDATED" else "STUDENT",
            },
            "timestamp": ts_iso,
        })

        is_failed_or_banned = status in ("FAILED", "BANNED")
        if is_failed_or_banned and cs["is_counted_in_gpa"]:
            student_failed_credits[st["_id"]] = student_failed_credits.get(st["_id"], 0) + cs["credits"]

        key = (st["_id"], semester)
        if key not in student_sem_stats:
            student_sem_stats[key] = {
                "student_id": st["_id"],
                "student_code": st["student_code"],
                "full_name": st["full_name"],
                "faculty": st["faculty"],
                "program_name": st["program_name"],
                "language": st["language"],
                "major_code": st["major_code"],
                "major": st["major"],
                "cohort": st["cohort"],
                "class_admin": st["class_admin"],
                "year_level": st["year_level"],
                "cumulative_gpa_4": st["academic_summary"]["cumulative_gpa_4"],
                "student_status": st["status"],
                "semester": semester,
                "weighted_4": 0.0,
                "credits": 0,
                "failed_count": 0,
            }
        rec = student_sem_stats[key]
        if cs["is_counted_in_gpa"]:
            rec["weighted_4"] += final_4 * cs["credits"]
            rec["credits"] += cs["credits"]
            if is_failed_or_banned:
                rec["failed_count"] += 1

    warnings = []
    w_idx = 1
    now_iso = datetime.datetime.now(datetime.timezone.utc).isoformat()
    for rec in student_sem_stats.values():
        if rec["student_status"] != "ACTIVE" or rec["credits"] == 0:
            continue

        gpa_sem = round(rec["weighted_4"] / rec["credits"], 2)
        cum_gpa_4 = rec["cumulative_gpa_4"]
        cum_threshold = cumulative_gpa_warning_threshold(rec["year_level"])
        sem_threshold = 0.80 if rec["semester"].endswith("-1") and rec["year_level"] == 1 else 1.00
        failed_f_credits = student_failed_credits.get(rec["student_id"], 0)

        reasons = []
        if cum_gpa_4 < cum_threshold:
            reasons.append(f"GPA tích lũy ({cum_gpa_4}) < {cum_threshold:.2f} (năm {rec['year_level']})")
        if gpa_sem < sem_threshold:
            reasons.append(f"GPA học kỳ {rec['semester']} ({gpa_sem}) < {sem_threshold:.2f}")
        if failed_f_credits > 24:
            reasons.append(f"Tín chỉ điểm F tồn đọng ({failed_f_credits} TC) > 24 TC")

        if reasons:
            warnings.append({
                "_id": f"wrn_{w_idx:06d}",
                "student_id": rec["student_id"],
                "student_code": rec["student_code"],
                "full_name": rec["full_name"],
                "faculty": rec["faculty"],
                "program_name": rec["program_name"],
                "language": rec["language"],
                "major_code": rec["major_code"],
                "major": rec["major"],
                "cohort": rec["cohort"],
                "class_admin": rec["class_admin"],
                "year_level": rec["year_level"],
                "semester": rec["semester"],
                "semester_gpa_4": gpa_sem,
                "cumulative_gpa_4": cum_gpa_4,
                "failed_f_credits_accumulated": failed_f_credits,
                "failed_courses_in_semester": rec["failed_count"],
                "warning_level": 2 if (gpa_sem < 0.80 or failed_f_credits > 30) else 1,
                "reasons": reasons,
                "created_at": now_iso,
            })
            w_idx += 1

    return enrollments, logs, warnings


def save_json(data: list[dict] | dict, filepath: Path, pretty: bool = True) -> None:
    """Ghi dữ liệu ra tệp JSON."""
    filepath.parent.mkdir(parents=True, exist_ok=True)
    with open(filepath, "w", encoding="utf-8") as f:
        if pretty:
            json.dump(data, f, ensure_ascii=False, indent=2)
        else:
            json.dump(data, f, ensure_ascii=False, separators=(",", ":"))


def main() -> None:
    parser = argparse.ArgumentParser(description="Gen dữ liệu K69..K76 (lớp A/K/E) theo CTĐT Khoa CNTT - ĐHSPHN xuất ra JSON.")
    parser.add_argument("--students", type=int, default=640, help="Số lượng sinh viên (mặc định: 640)")
    parser.add_argument("--classes", type=int, default=96, help="Số lượng lớp học phần (mặc định: 96)")
    parser.add_argument("--enrollments", type=int, default=3000, help="Số lượng bản ghi bảng điểm (mặc định: 3000)")
    parser.add_argument("--out", type=str, default="output_json", help="Thư mục xuất file JSON")
    parser.add_argument("--compact", action="store_true", help="Xuất JSON gọn không thụt lề")
    args = parser.parse_args()

    pretty = not args.compact
    out_dir = Path(args.out)

    programs = generate_programs()
    courses = generate_courses()
    lecturers = generate_lecturers(count=12)
    students = generate_students(args.students)
    classes = generate_classes(courses, lecturers, total_classes=args.classes)
    users = generate_users(students, lecturers)
    enrollments, logs, warnings = generate_enrollments_logs_and_warnings(
        students, courses, classes, args.enrollments
    )

    save_json(programs, out_dir / "programs.json", pretty=pretty)
    save_json(users, out_dir / "users.json", pretty=pretty)
    save_json(students, out_dir / "students.json", pretty=pretty)
    save_json(courses, out_dir / "courses.json", pretty=pretty)
    save_json(classes, out_dir / "classes.json", pretty=pretty)
    save_json(enrollments, out_dir / "enrollments.json", pretty=pretty)
    save_json(logs, out_dir / "learning_logs.json", pretty=pretty)
    save_json(warnings, out_dir / "warnings.json", pretty=pretty)

    print(f"Đã xuất đủ dữ liệu tại: {os.path.abspath(out_dir)}")
    print(f"- programs.json: {len(programs)} bản ghi")
    print(f"- users.json: {len(users)} bản ghi")
    print(f"- students.json: {len(students)} bản ghi")
    print(f"- courses.json: {len(courses)} bản ghi")
    print(f"- classes.json: {len(classes)} bản ghi")
    print(f"- enrollments.json: {len(enrollments)} bản ghi")
    print(f"- learning_logs.json: {len(logs)} bản ghi")
    print(f"- warnings.json: {len(warnings)} bản ghi")


if __name__ == "__main__":
    main()