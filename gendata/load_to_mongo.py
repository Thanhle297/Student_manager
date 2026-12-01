"""
Nạp dữ liệu JSON do student.py sinh ra vào MongoDB.

- Xóa (drop) 8 collection của dự án rồi nạp lại từ đầu.
- Đổi các trường thời gian từ chuỗi ISO 8601 sang kiểu BSON Date
  (cần cho TTL index và truy vấn theo khoảng thời gian).

Ví dụ:
    python load_to_mongo.py --dir output_json_100k
    python load_to_mongo.py --dir output_json --uri mongodb://localhost:27017/student_manager
"""
import argparse
import datetime
import json
import os
import time
from pathlib import Path
from urllib.parse import urlparse

from pymongo import MongoClient

BATCH_SIZE = 5000

# collection -> các trường thời gian cần đổi sang Date (hỗ trợ đường dẫn lồng nhau bằng dấu chấm)
DATE_FIELDS: dict[str, list[str]] = {
    "programs": [],
    "lecturers": [],
    "users": ["created_at"],
    "students": ["dob", "created_at", "updated_at"],
    "courses": ["created_at"],
    "classes": ["created_at"],
    "enrollments": ["updated_at"],
    "learning_logs": ["timestamp"],
    "warnings": ["created_at"],
}


def read_default_uri() -> str:
    """Lấy MONGODB_URI từ biến môi trường hoặc backend/.env."""
    if os.environ.get("MONGODB_URI"):
        return os.environ["MONGODB_URI"]
    env_file = Path(__file__).resolve().parent.parent / "backend" / ".env"
    if env_file.exists():
        for line in env_file.read_text(encoding="utf-8").splitlines():
            if line.strip().startswith("MONGODB_URI="):
                return line.split("=", 1)[1].strip().strip('"').strip("'")
    return "mongodb://localhost:27017/student_manager"


def to_date(value: str) -> datetime.datetime:
    """Chuỗi ISO 8601 ('2026-06-20T00:53:48.329623+00:00' hoặc '2005-03-11') -> datetime UTC."""
    dt = datetime.datetime.fromisoformat(value)
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=datetime.timezone.utc)
    return dt.astimezone(datetime.timezone.utc)


def convert_dates(doc: dict, fields: list[str]) -> None:
    for path in fields:
        parts = path.split(".")
        node = doc
        for p in parts[:-1]:
            node = node.get(p) if isinstance(node, dict) else None
            if node is None:
                break
        else:
            val = node.get(parts[-1])
            if isinstance(val, str):
                node[parts[-1]] = to_date(val)


def main() -> None:
    parser = argparse.ArgumentParser(description="Nạp dữ liệu JSON vào MongoDB (drop & reload).")
    parser.add_argument("--dir", default="output_json_100k", help="Thư mục chứa các file JSON")
    parser.add_argument("--uri", default=None, help="MongoDB URI (mặc định: MONGODB_URI trong backend/.env)")
    parser.add_argument("--db", default=None, help="Tên database (mặc định: lấy từ URI)")
    args = parser.parse_args()

    uri = args.uri or read_default_uri()
    db_name = args.db or urlparse(uri).path.lstrip("/") or "student_manager"
    src = Path(args.dir)

    missing = [n for n in DATE_FIELDS if not (src / f"{n}.json").exists()]
    if missing:
        raise SystemExit(f"Thiếu file JSON trong {src}: {', '.join(m + '.json' for m in missing)}")

    client = MongoClient(uri, serverSelectionTimeoutMS=5000)
    db = client[db_name]
    print(f"Nạp {src} -> {db_name}")

    for name, date_fields in DATE_FIELDS.items():
        t0 = time.time()
        with open(src / f"{name}.json", encoding="utf-8") as f:
            docs = json.load(f)

        for d in docs:
            convert_dates(d, date_fields)

        db.drop_collection(name)
        for i in range(0, len(docs), BATCH_SIZE):
            db[name].insert_many(docs[i:i + BATCH_SIZE], ordered=False)

        print(f"- {name}: {len(docs):>7} bản ghi ({time.time() - t0:.1f}s)")

    print("Hoàn tất.")


if __name__ == "__main__":
    main()
