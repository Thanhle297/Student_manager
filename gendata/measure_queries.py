"""
Đo hiệu năng các truy vấn tiêu biểu TRƯỚC và SAU khi tạo index.

Quy trình (mặc định, --phase both):
  1. Xóa các index do create_indexes.py tạo  -> đo baseline (COLLSCAN)
  2. Tạo lại toàn bộ index                    -> đo lại (IXSCAN)
  3. In bảng so sánh (Markdown) và lưu JSON/Markdown vào results/

Mỗi truy vấn chạy lặp --runs lần, bỏ lần đầu (cold cache), lấy trung bình:
  - executionTimeMillis: lấy từ explain("executionStats")
  - wall_ms: thời gian thực tế (client) để chạy truy vấn và đọc hết kết quả
Ngoài ra ghi totalDocsExamined, totalKeysExamined, nReturned và kế hoạch thực thi.

Ví dụ:
    python measure_queries.py
    python measure_queries.py --db student_manager_50k --runs 10
    python measure_queries.py --phase after      # chỉ đo trạng thái hiện tại (không xóa/tạo index)
"""
import argparse
import json
import statistics
import time
from pathlib import Path

from create_indexes import create_all, drop_all, get_db, other_indexes


def build_queries(db, semester: str) -> list[dict]:
    """Bộ truy vấn kiểm thử. Q1-Q4 theo báo cáo (mục 4.1), Q5-Q6 là các truy vấn API bổ sung."""
    stu = db.students.find_one({"status": "ACTIVE"}, sort=[("_id", 1)])
    return [
        {
            "id": "Q1", "title": "Tìm sinh viên theo mã và lớp hành chính", "coll": "students",
            "find": {"filter": {"student_code": stu["student_code"], "class_admin": stu["class_admin"]}},
        },
        {
            "id": "Q2", "title": f"Lọc bảng điểm học kỳ {semester}, trạng thái PASSED, điểm giảm dần (100 bản ghi đầu)",
            "coll": "enrollments",
            "find": {"filter": {"semester": semester, "result_status": "PASSED"},
                     "sort": {"final_score_10": -1}, "limit": 100},
        },
        {
            "id": "Q3", "title": f"Aggregation: tỷ lệ đạt và điểm TB theo ngành, học kỳ {semester}", "coll": "enrollments",
            "pipeline": [
                {"$match": {"semester": semester}},
                {"$group": {
                    "_id": "$student_snapshot.major_code",
                    "total": {"$sum": 1},
                    "passed": {"$sum": {"$cond": [{"$eq": ["$result_status", "PASSED"]}, 1, 0]}},
                    "avg_score_10": {"$avg": "$final_score_10"},
                }},
                {"$project": {"total": 1, "avg_score_10": {"$round": ["$avg_score_10", 2]},
                              "pass_rate": {"$round": [{"$multiply": [{"$divide": ["$passed", "$total"]}, 100]}, 2]}}},
                {"$sort": {"pass_rate": -1}},
            ],
        },
        {
            "id": "Q4", "title": "Lịch sử học tập gần nhất của một sinh viên (20 sự kiện)", "coll": "learning_logs",
            "find": {"filter": {"student_id": stu["_id"]}, "sort": {"timestamp": -1}, "limit": 20},
        },
        {
            "id": "Q5", "title": "Bảng điểm của một sinh viên theo học kỳ", "coll": "enrollments",
            "find": {"filter": {"student_id": stu["_id"]}, "sort": {"semester": 1}},
        },
        {
            "id": "Q6", "title": f"Danh sách cảnh báo học vụ học kỳ {semester}, mức độ giảm dần (50 bản ghi đầu)",
            "coll": "warnings",
            "find": {"filter": {"semester": semester}, "sort": {"warning_level": -1, "cumulative_gpa_4": 1}, "limit": 50},
        },
    ]


def explain_command(db, q: dict) -> dict:
    if "pipeline" in q:
        cmd = {"explain": {"aggregate": q["coll"], "pipeline": q["pipeline"], "cursor": {}},
               "verbosity": "executionStats"}
    else:
        f = {"find": q["coll"], "filter": q["find"]["filter"]}
        if "sort" in q["find"]:
            f["sort"] = q["find"]["sort"]
        if "limit" in q["find"]:
            f["limit"] = q["find"]["limit"]
        cmd = {"explain": f, "verbosity": "executionStats"}
    return db.command(cmd)


def run_query(db, q: dict) -> int:
    """Chạy thật truy vấn, đọc hết kết quả, trả về số bản ghi."""
    coll = db[q["coll"]]
    if "pipeline" in q:
        return len(list(coll.aggregate(q["pipeline"])))
    cur = coll.find(q["find"]["filter"])
    if "sort" in q["find"]:
        cur = cur.sort(list(q["find"]["sort"].items()))
    if "limit" in q["find"]:
        cur = cur.limit(q["find"]["limit"])
    return len(list(cur))


def find_key(node, key):
    """Tìm giá trị đầu tiên của `key` trong cấu trúc dict/list lồng nhau (ưu tiên cấp nông)."""
    if isinstance(node, dict):
        if key in node:
            return node[key]
        for v in node.values():
            r = find_key(v, key)
            if r is not None:
                return r
    elif isinstance(node, list):
        for v in node:
            r = find_key(v, key)
            if r is not None:
                return r
    return None


def collect(node, key, out: list):
    if isinstance(node, dict):
        for k, v in node.items():
            if k == key and isinstance(v, str):
                out.append(v)
            collect(v, key, out)
    elif isinstance(node, list):
        for v in node:
            collect(v, key, out)


def summarize_plan(explain: dict) -> str:
    planner = find_key(explain, "queryPlanner")
    win = planner.get("winningPlan") if planner else None
    stages, indexes = [], []
    collect(win, "stage", stages)
    collect(win, "indexName", indexes)
    scan = "COLLSCAN" if "COLLSCAN" in stages else ("IXSCAN" if "IXSCAN" in stages else "/".join(stages) or "?")
    text = scan + (f" ({', '.join(dict.fromkeys(indexes))})" if indexes else "")
    if "SORT" in stages:
        text += " + SORT trong bộ nhớ"
    return text


def measure(db, q: dict, runs: int) -> dict:
    exec_ms, wall_ms, last = [], [], None
    for i in range(runs):
        explain = explain_command(db, q)
        t0 = time.perf_counter()
        n_returned = run_query(db, q)
        wall = (time.perf_counter() - t0) * 1000
        if i == 0:
            continue  # bỏ lần đầu (cold cache)
        stats = find_key(explain, "executionStats") or {}
        exec_ms.append(stats.get("executionTimeMillis") or find_key(explain, "executionTimeMillis") or 0)
        wall_ms.append(wall)
        last = (explain, n_returned)

    explain, n_returned = last
    stats = find_key(explain, "executionStats") or {}
    return {
        "execution_ms": round(statistics.mean(exec_ms), 2),
        "wall_ms": round(statistics.mean(wall_ms), 2),
        "docs_examined": stats.get("totalDocsExamined", find_key(explain, "totalDocsExamined")),
        "keys_examined": stats.get("totalKeysExamined", find_key(explain, "totalKeysExamined")),
        "n_returned": n_returned,
        "plan": summarize_plan(explain),
    }


def measure_all(db, queries: list[dict], runs: int, label: str) -> dict:
    print(f"\n== Đo: {label} ({runs} lần/truy vấn, bỏ lần đầu) ==")
    res = {}
    for q in queries:
        r = measure(db, q, runs)
        res[q["id"]] = r
        print(f"  {q['id']}: {r['wall_ms']:>8.2f} ms (explain {r['execution_ms']:>6.2f} ms) | "
              f"docs={r['docs_examined']} keys={r['keys_examined']} trả về={r['n_returned']} | {r['plan']}")
    return res


def speedup(before: float, after: float) -> str:
    if not after:
        return "-"
    return f"{before / after:.1f}x"


def render_markdown(db_name: str, counts: dict, queries: list[dict], before: dict, after: dict) -> str:
    lines = [
        f"### Kết quả đo hiệu năng - database `{db_name}`",
        "",
        "Quy mô: " + ", ".join(f"`{k}` = {v:,}" for k, v in counts.items()),
        "",
        "| Truy vấn | Trước index (ms) | Sau index (ms) | Tăng tốc | Docs quét (trước → sau) | Kế hoạch sau index |",
        "| ----- | ----- | ----- | ----- | ----- | ----- |",
    ]
    for q in queries:
        b, a = before[q["id"]], after[q["id"]]
        lines.append(
            f"| **{q['id']}:** {q['title']} | {b['wall_ms']:.2f} | {a['wall_ms']:.2f} | "
            f"{speedup(b['wall_ms'], a['wall_ms'])} | {b['docs_examined']:,} → {a['docs_examined']:,} | {a['plan']} |"
        )
    lines += ["", "Thời gian là trung bình thực tế phía client (đã bỏ lần chạy đầu). "
                  "Số liệu `executionTimeMillis` của explain được lưu trong file JSON."]
    return "\n".join(lines)


def main() -> None:
    parser = argparse.ArgumentParser(description="Đo hiệu năng truy vấn trước/sau khi tạo index.")
    parser.add_argument("--uri", default=None, help="MongoDB URI (mặc định: backend/.env)")
    parser.add_argument("--db", default=None, help="Tên database (mặc định: lấy từ URI)")
    parser.add_argument("--semester", default="2026-1", help="Học kỳ dùng cho các truy vấn (mặc định: 2026-1)")
    parser.add_argument("--runs", type=int, default=10, help="Số lần chạy mỗi truy vấn (mặc định: 10)")
    parser.add_argument("--phase", choices=["both", "before", "after"], default="both",
                        help="both: xóa index -> đo -> tạo index -> đo; before: xóa index rồi đo; after: chỉ đo hiện trạng")
    parser.add_argument("--out", default=str(Path(__file__).resolve().parent / "results"),
                        help="Thư mục lưu kết quả (mặc định: gendata/results)")
    args = parser.parse_args()

    db = get_db(args.uri, args.db)
    queries = build_queries(db, args.semester)
    counts = {c: db[c].estimated_document_count() for c in ["students", "enrollments", "learning_logs", "warnings"]}
    print(f"Database: {db.name} | " + ", ".join(f"{k}={v:,}" for k, v in counts.items()))

    before = after = None
    if args.phase in ("both", "before"):
        print("\nXóa các index do create_indexes.py tạo để đo baseline...")
        drop_all(db, verbose=False)
        extra = other_indexes(db)
        if extra:
            print(f"  [CẢNH BÁO] Còn index khác ngoài _id, baseline có thể không thuần: {', '.join(extra)}")
        before = measure_all(db, queries, args.runs, "TRƯỚC khi tạo index")
    if args.phase in ("both", "after"):
        if args.phase == "both":
            print("\nTạo lại toàn bộ index...")
            if create_all(db, verbose=False):
                raise SystemExit("Có index tạo lỗi, dừng đo.")
        after = measure_all(db, queries, args.runs, "SAU khi tạo index" if args.phase == "both" else "hiện trạng")

    out_dir = Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)
    payload = {"database": db.name, "semester": args.semester, "runs": args.runs, "counts": counts,
               "queries": {q["id"]: q["title"] for q in queries}, "before": before, "after": after}
    (out_dir / f"perf_{db.name}.json").write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")

    if before and after:
        md = render_markdown(db.name, counts, queries, before, after)
        (out_dir / f"perf_{db.name}.md").write_text(md + "\n", encoding="utf-8")
        print("\n" + md)
    print(f"\nĐã lưu kết quả vào {out_dir}/perf_{db.name}.json")


if __name__ == "__main__":
    main()
