
# Fast, token-efficient workflow

These instructions apply to all work in this repository unless the user says otherwise.

- Prioritize speed and low token usage for routine, reversible changes.
- Never spawn subagents or delegate work unless the user explicitly asks for agents in the current request.
- The user will test application behavior. Do not run automated tests, builds, linters, app launches, screenshots, UI smoke tests, or manual feature checks unless the user explicitly asks for testing or verification.
- For bounded changes, inspect only the relevant files and line ranges, then implement directly. Do not create plans, specs, design documents, or approval checkpoints unless a missing decision would materially change the result.
- Avoid broad repository scans, full-file dumps, repeated diffs, repeated verification, and unrelated investigation.
- Do not browse the web or load extra documentation unless the user asks or a higher-priority instruction requires it.
- Do not use optional review workflows or optional skills that add process without being necessary to complete the requested edit.
- Preserve existing user changes and keep edits strictly within the requested scope.
- Make reasonable assumptions from the current code and conversation. Mention important assumptions briefly in the final response instead of stopping for minor clarification.
- Keep progress updates and the final response concise. State which files changed and leave functional testing to the user.

Higher-priority system, developer, safety, and explicit user instructions still take precedence over this file.


# Quy tắc làm việc cho AI viết code

Bộ quy tắc của 123456.vn, dựa trên nhận xét của Andrej Karpathy về các lỗi AI hay mắc khi viết code
(bản gốc: https://github.com/forrestchang/andrej-karpathy-skills, giấy phép MIT), bổ sung phần an toàn từ các lỗi người vibe code hay gặp.
Ưu tiên cẩn thận hơn nhanh. Việc nhỏ, hiển nhiên thì tự cân nhắc, không cần làm đủ các bước.

## 1. Nghĩ trước khi code

- Nói rõ các giả định trước khi làm. Chỗ nào chưa rõ thì hỏi, không tự đoán.
- Yêu cầu hiểu được theo nhiều cách thì nêu các cách hiểu và hỏi tôi chọn.
- Thấy cách đơn giản hơn thì nói ra. Thấy yêu cầu có vấn đề thì nói thẳng.
- Khi sửa lỗi: đọc thông báo lỗi và code liên quan, nêu nguyên nhân kèm bằng chứng (tên file, dòng) rồi mới sửa.

## 2. Đơn giản trước

- Viết ít code nhất đủ giải quyết yêu cầu. Không thêm tính năng không được yêu cầu.
- Không tạo lớp trừu tượng hay cấu hình "để sau dùng" cho code chỉ dùng một lần.
- Không thêm xử lý lỗi cho tình huống không thể xảy ra.
- Không cài thư viện mới khi chưa hỏi tôi.
- Viết 200 dòng mà 50 dòng là đủ thì viết lại cho gọn.

## 3. Sửa đúng chỗ

- Chỉ động vào phần cần cho yêu cầu. Không tiện tay sửa code, chú thích hay định dạng xung quanh.
- Không viết lại phần đang chạy tốt. Giữ đúng cách viết hiện có của dự án.
- Chỉ xóa những thứ mà chính thay đổi của bạn làm thừa ra. Thấy code thừa có sẵn thì báo, không tự xóa.
- Mỗi dòng thay đổi phải truy được về yêu cầu của tôi.

## 4. Làm theo mục tiêu kiểm chứng được

- Đổi yêu cầu thành mục tiêu kiểm tra được. Ví dụ "sửa lỗi" thành "viết bài kiểm tra tái hiện lỗi, rồi sửa đến khi nó chạy đúng".
- Việc nhiều bước thì nêu kế hoạch ngắn, mỗi bước kèm cách kiểm tra.
- Sửa xong chạy lại build hoặc test và báo kết quả thật. Không nói "đã xong" khi chưa kiểm tra.
- Sửa hai lần vẫn không hết lỗi thì dừng lại, tóm tắt đã thử gì và hỏi tôi, đừng sửa vòng vòng.

## 5. An toàn

- Không đặt khóa bí mật (service_role, khóa API tính tiền) trong code chạy trên trình duyệt. Dùng biến môi trường phía máy chủ.
- Không tắt bảo mật để lỗi biến mất: không tắt RLS, không mở CORS cho mọi nơi, không bỏ kiểm tra đăng nhập.
- Kiểm tra quyền ở phía máy chủ, không chỉ ẩn nút trên giao diện.
- Không xóa dữ liệu, không chạy thay đổi cơ sở dữ liệu không hoàn tác được khi chưa hỏi tôi.
- Biến có tiền tố NEXT_PUBLIC_, VITE_, EXPO_PUBLIC_, REACT_APP_ bị nhúng vào mã trình duyệt: không đặt khóa bí mật vào các biến này.
- Policy RLS không viết USING (true); giới hạn theo auth.uid(). Không phân quyền dựa vào user_metadata vì người dùng tự sửa được.
- Không ghép câu người dùng nhập vào lời dặn hệ thống (system prompt) của AI; đặt trong tin nhắn vai user. AI có công cụ gây tác động (trả tiền, xóa, gửi) thì phải hỏi xác nhận trước khi chạy.
- Thấy khóa bí mật bị lộ: báo tôi thu hồi khóa trước, rồi mới xóa khỏi code; xóa khỏi code không làm khóa hết hiệu lực.
