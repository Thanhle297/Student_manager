"""
Tạo (hoặc xóa) bộ chỉ mục của cơ sở dữ liệu student_manager.

Chạy lại nhiều lần vẫn an toàn: index đã tồn tại với cùng định nghĩa sẽ được MongoDB bỏ qua.

Ví dụ:
    python create_indexes.py             # tạo toàn bộ index
    python create_indexes.py --list      # xem các index hiện có
    python create_indexes.py --drop      # xóa các index do script này tạo (giữ nguyên _id)
    python create_indexes.py --db student_manager_50k
"""
import argparse
import os
import sys
import time
from pathlib import Path
from urllib.parse import urlparse

from pymongo import ASCENDING as ASC, DESCENDING as DESC, TEXT, MongoClient
from pymongo.errors import OperationFailure

TTL_LEARNING_LOGS_SECONDS = 63072000  # 2 năm

# (collection, tên index, danh sách khóa, tùy chọn bổ sung)
INDEXES: list[tuple[str, str, list[tuple[str, object]], dict]] = [
    # ---- users ----
    ("users", "uq_users_username", [("username", ASC)], {"unique": True}),
    ("users", "uq_users_email", [("email", ASC)], {"unique": True}),
    # Admin có linked_profile_id = null nên dùng partial index để unique không bị vướng
    ("users", "uq_users_linked_profile_id", [("linked_profile_id", ASC)],
     {"unique": True, "partialFilterExpression": {"linked_profile_id": {"$type": "string"}}}),

    # ---- programs ----
    ("programs", "uq_programs_program_id", [("program_id", ASC)], {"unique": True}),

    # ---- lecturers ----
    ("lecturers", "uq_lecturers_lecturer_id", [("lecturer_id", ASC)], {"unique": True}),
    ("lecturers", "uq_lecturers_lecturer_code", [("lecturer_code", ASC)], {"unique": True}),
    ("lecturers", "uq_lecturers_email", [("email", ASC)], {"unique": True}),

    # ---- students ----
    ("students", "uq_students_student_code", [("student_code", ASC)], {"unique": True}),
    ("students", "ix_students_cohort_class_status",
     [("cohort", ASC), ("class_admin", ASC), ("status", ASC)], {}),
    ("students", "ix_students_cohort_gpa",
     [("cohort", ASC), ("academic_summary.cumulative_gpa_4", DESC)], {}),
    # students có trường `language` (Tiếng Việt/Tiếng Anh) nên phải đổi language_override,
    # nếu không MongoDB hiểu nhầm đó là ngôn ngữ của document và báo lỗi "language override unsupported".
    ("students", "tx_students_full_name", [("full_name", TEXT)],
     {"default_language": "none", "language_override": "text_language"}),

    # ---- courses ----
    ("courses", "uq_courses_course_code", [("course_code", ASC)], {"unique": True}),
    ("courses", "ix_courses_major_codes", [("major_codes", ASC)], {}),

    # ---- classes ----
    ("classes", "uq_classes_class_code", [("class_code", ASC)], {"unique": True}),
    ("classes", "ix_classes_lecturer_semester", [("lecturer_id", ASC), ("semester", ASC)], {}),
    ("classes", "ix_classes_semester_class_admin", [("semester", ASC), ("class_admin", ASC)], {}),

    # ---- enrollments ----
    ("enrollments", "uq_enrollments_student_semester_course_attempt",
     [("student_id", ASC), ("semester", ASC), ("course_id", ASC), ("attempt", ASC)], {"unique": True}),
    ("enrollments", "ix_enrollments_semester_status_score",
     [("semester", ASC), ("result_status", ASC), ("final_score_10", DESC)], {}),
    ("enrollments", "ix_enrollments_course_semester_status",
     [("course_id", ASC), ("semester", ASC), ("result_status", ASC)], {}),
    ("enrollments", "ix_enrollments_class_student_code",
     [("class_id", ASC), ("student_snapshot.student_code", ASC)], {}),
    ("enrollments", "ix_enrollments_semester_major_cohort",
     [("semester", ASC), ("student_snapshot.major_code", ASC), ("student_snapshot.cohort", ASC)], {}),

    # ---- learning_logs ----
    ("learning_logs", "ix_logs_student_timestamp", [("student_id", ASC), ("timestamp", DESC)], {}),
    ("learning_logs", "ix_logs_class_event_timestamp",
     [("class_id", ASC), ("event_type", ASC), ("timestamp", DESC)], {}),
    # TTL chỉ có tác dụng khi timestamp là kiểu Date (xem load_to_mongo.py)
    ("learning_logs", "ttl_logs_timestamp", [("timestamp", ASC)],
     {"expireAfterSeconds": TTL_LEARNING_LOGS_SECONDS}),

    # ---- warnings ----
    ("warnings", "uq_warnings_student_semester", [("student_id", ASC), ("semester", ASC)], {"unique": True}),
    ("warnings", "ix_warnings_semester_level_gpa",
     [("semester", ASC), ("warning_level", DESC), ("cumulative_gpa_4", ASC)], {}),
]


def read_default_uri() -> str:
    if os.environ.get("MONGODB_URI"):
        return os.environ["MONGODB_URI"]
    env_file = Path(__file__).resolve().parent.parent / "backend" / ".env"
    if env_file.exists():
        for line in env_file.read_text(encoding="utf-8").splitlines():
            if line.strip().startswith("MONGODB_URI="):
                return line.split("=", 1)[1].strip().strip('"').strip("'")
    return "mongodb://localhost:27017/student_manager"


def get_db(uri: str | None = None, db_name: str | None = None):
    uri = uri or read_default_uri()
    db_name = db_name or urlparse(uri).path.lstrip("/") or "student_manager"
    return MongoClient(uri, serverSelectionTimeoutMS=5000)[db_name]


def create_all(db, verbose: bool = True) -> int:
    """Tạo toàn bộ index. Trả về số index bị lỗi."""
    failures = 0
    for coll, name, keys, opts in INDEXES:
        t0 = time.time()
        try:
            db[coll].create_index(keys, name=name, **opts)
            if verbose:
                print(f"  [OK]  {coll}.{name} ({time.time() - t0:.2f}s)")
        except OperationFailure as e:
            failures += 1
            hint = " (dữ liệu đang có bản ghi trùng)" if e.code == 11000 else ""
            print(f"  [LỖI] {coll}.{name}: {e.details.get('errmsg', e) if e.details else e}{hint}")
    return failures


def drop_all(db, verbose: bool = True) -> None:
    """Xóa các index do script này tạo (không đụng tới _id và index khác)."""
    for coll, name, _, _ in INDEXES:
        try:
            db[coll].drop_index(name)
            if verbose:
                print(f"  [XÓA] {coll}.{name}")
        except OperationFailure:
            pass  # chưa tồn tại


def other_indexes(db) -> list[str]:
    """Các index ngoài _id và ngoài danh sách của script (để cảnh báo khi đo baseline)."""
    own = {(c, n) for c, n, _, _ in INDEXES}
    found = []
    for coll in sorted({c for c, *_ in INDEXES}):
        for ix in db[coll].list_indexes():
            if ix["name"] != "_id_" and (coll, ix["name"]) not in own:
                found.append(f"{coll}.{ix['name']}")
    return found


def list_all(db) -> None:
    for coll in sorted({c for c, *_ in INDEXES}):
        print(f"{coll} ({db[coll].estimated_document_count()} bản ghi)")
        for ix in db[coll].list_indexes():
            extra = []
            if ix.get("unique"):
                extra.append("unique")
            if "expireAfterSeconds" in ix:
                extra.append(f"TTL {ix['expireAfterSeconds']}s")
            if "partialFilterExpression" in ix:
                extra.append("partial")
            key = dict(ix["key"]) if "weights" not in ix else {k: "text" for k in ix["weights"]}
            print(f"  - {ix['name']}: {key} {' '.join(extra)}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Tạo/xóa bộ chỉ mục của student_manager.")
    parser.add_argument("--uri", default=None, help="MongoDB URI (mặc định: backend/.env)")
    parser.add_argument("--db", default=None, help="Tên database (mặc định: lấy từ URI)")
    group = parser.add_mutually_exclusive_group()
    group.add_argument("--drop", action="store_true", help="Xóa các index do script này tạo")
    group.add_argument("--list", action="store_true", help="Liệt kê index hiện có")
    args = parser.parse_args()

    db = get_db(args.uri, args.db)
    print(f"Database: {db.name}")

    if args.list:
        list_all(db)
    elif args.drop:
        drop_all(db)
    else:
        failures = create_all(db)
        print(f"Hoàn tất: {len(INDEXES) - failures}/{len(INDEXES)} index.")
        if failures:
            sys.exit(1)


if __name__ == "__main__":
    main()
