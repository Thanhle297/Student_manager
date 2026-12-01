import { Link } from "react-router-dom";

export function NotFound() {
  return (
    <section>
      <p className="font-serif text-7xl font-semibold text-redink">404</p>
      <h1 className="mt-2 text-2xl font-semibold">Không tìm thấy trang</h1>
      <p className="mt-2 text-muted">Đường dẫn không tồn tại hoặc đã được đổi.</p>
      <Link to="/" className="mt-4 inline-block text-bluink underline underline-offset-4">
        Về trang tổng quan
      </Link>
    </section>
  );
}
