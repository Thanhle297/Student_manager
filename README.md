# Student Manager

Hệ thống quản lý sinh viên Khoa CNTT (ĐHSP Hà Nội): backend Express + MongoDB, frontend React + Vite, kèm bộ script Python sinh và nạp dữ liệu mẫu.

```
student_manager/
├── backend/   API Express 5 + Mongoose (cổng 5000)
├── frontend/  React 19 + Vite + Tailwind (cổng 5173)
├── gendata/   Script Python: sinh dữ liệu, nạp vào MongoDB, tạo index, đo hiệu năng
└── docs/      Báo cáo, kế hoạch
```

## 1. Yêu cầu

- Node.js 22+ và npm
- MongoDB 6+ chạy ở `localhost:27017` (hoặc dùng MongoDB Atlas)
- Python 3.10+ (chỉ cần cho thư mục `gendata/`)

## 2. Cấu hình môi trường

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env   # không bắt buộc, để trống thì dùng proxy /api
```

`backend/.env`:

| Biến | Ý nghĩa | Mặc định trong file mẫu |
|---|---|---|
| `PORT` | Cổng API | `5000` |
| `MONGODB_URI` | Chuỗi kết nối MongoDB (tên DB nằm ở cuối URI) | `mongodb://localhost:27017/student_manager` |
| `JWT_SECRET` | Khóa ký JWT, **phải đổi thành chuỗi ngẫu nhiên dài** | — |
| `JWT_EXPIRES_IN` | Thời hạn token | `8h` |
| `CORS_ORIGIN` | Origin của frontend | `http://localhost:5173` |

Không commit file `.env` và không đặt khóa bí mật vào biến `VITE_*` của frontend.

## 3. Nạp dữ liệu vào MongoDB

Các script nằm trong `gendata/` và tự đọc `MONGODB_URI` từ `backend/.env` (hoặc biến môi trường cùng tên, hoặc tham số `--uri`).

### 3.1. Cài môi trường Python

```bash
cd gendata
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

### 3.2. Chọn nguồn dữ liệu

Có sẵn bộ dữ liệu lớn trong `gendata/output_json_100k/` (khoảng 136 MB, dùng làm mặc định). Nếu thư mục này không có (hoặc muốn bộ nhỏ hơn) thì sinh mới:

```bash
# Bộ mặc định: 640 sinh viên, 96 lớp học phần, 3000 bản ghi bảng điểm
python student.py --out output_json

# Tùy chỉnh quy mô
python student.py --students 5000 --classes 300 --enrollments 40000 --out output_json_5k --compact
```

Lưu ý: `load_to_mongo.py` yêu cầu đủ 9 file JSON: `programs`, `lecturers`, `users`, `students`, `courses`, `classes`, `enrollments`, `learning_logs`, `warnings`. Thư mục `output_json/` hiện có thiếu `lecturers.json`, nên hãy chạy lại `student.py` để sinh đủ trước khi nạp.

### 3.3. Nạp vào MongoDB

```bash
# Nạp bộ 100k (mặc định của script)
python load_to_mongo.py

# Hoặc chỉ định thư mục / URI / tên DB
python load_to_mongo.py --dir output_json
python load_to_mongo.py --dir output_json_100k --uri mongodb://localhost:27017/student_manager --db student_manager
```

> **Cảnh báo:** script **xóa (drop) rồi nạp lại** 9 collection của dự án. Dữ liệu cũ trong các collection này sẽ mất.

Script đổi các trường thời gian từ chuỗi ISO sang kiểu BSON Date (cần cho TTL index và truy vấn theo khoảng thời gian).

### 3.4. Tạo index

Chạy sau khi nạp dữ liệu:

```bash
python create_indexes.py          # tạo toàn bộ index
python create_indexes.py --list   # xem index hiện có
python create_indexes.py --drop   # xóa các index do script tạo (giữ _id)
```

Chạy lại nhiều lần vẫn an toàn. Index TTL của `learning_logs` có thời hạn 2 năm.

### 3.5. (Tùy chọn) Đo hiệu năng truy vấn trước/sau khi có index

```bash
python measure_queries.py                    # xóa index → đo → tạo lại index → đo → so sánh
python measure_queries.py --phase after      # chỉ đo trạng thái hiện tại
python measure_queries.py --runs 10 --semester 2026-1
```

Kết quả lưu ở `gendata/results/`. Script này xóa rồi tạo lại index, nên chỉ chạy trên DB dùng để thử nghiệm.

### 3.6. Tài khoản đăng nhập mẫu

Mọi tài khoản sinh ra đều có mật khẩu mặc định `HNUE@2026` (script lưu SHA-256, backend tự nâng lên bcrypt ở lần đăng nhập đầu):

| Vai trò | Username |
|---|---|
| ADMIN | `admin_cntt` |
| LECTURER | mã giảng viên viết thường (xem `users.json`) |
| STUDENT | mã sinh viên (9 chữ số, ví dụ `765xxxxxx`) |

Chỉ dùng cho môi trường dev, phải đổi mật khẩu nếu triển khai thật.

## 4. Chạy backend

```bash
cd backend
npm install
npm run dev     # tự reload khi sửa code
# hoặc: npm start
```

API chạy tại http://localhost:5000. Nếu báo `Thiếu biến môi trường bắt buộc`, kiểm tra lại `backend/.env`.

## 5. Chạy frontend

```bash
cd frontend
npm install
npm run dev
```

Mở http://localhost:5173. Khi `VITE_API_BASE_URL` để trống, Vite proxy mọi request `/api` sang `http://localhost:5000`, vì vậy cần chạy backend trước.

Build production:

```bash
npm run build     # kiểm tra kiểu TypeScript rồi build ra dist/
npm run preview
```

Thư mục `frontend/` có sẵn `Dockerfile` và `nginx.conf` (build bằng Vite rồi phục vụ bằng nginx, chuyển tiếp `/api` sang backend).

## 6. Thứ tự chạy nhanh

```bash
# 1. MongoDB đang chạy
# 2. Nạp dữ liệu
cd gendata && source .venv/bin/activate && python load_to_mongo.py && python create_indexes.py && cd ..
# 3. Backend (terminal 1)
cd backend && npm run dev
# 4. Frontend (terminal 2)
cd frontend && npm run dev
```

Đăng nhập bằng `admin_cntt` / `HNUE@2026`.
