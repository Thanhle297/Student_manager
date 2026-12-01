import { Link } from "react-router-dom";

export function Forbidden({ message }: { message?: string }) {
  return (
    <section>
      <p className="font-serif text-7xl font-semibold text-redink">403</p>
      <h1 className="mt-2 text-2xl font-semibold">Bạn không có quyền xem trang này</h1>
      <p className="mt-2 text-muted">{message ?? "Tài khoản của bạn không được cấp quyền với nội dung này."}</p>
      <Link to="/" className="mt-4 inline-block text-bluink underline underline-offset-4">
        Về trang tổng quan
      </Link>
    </section>
  );
}
