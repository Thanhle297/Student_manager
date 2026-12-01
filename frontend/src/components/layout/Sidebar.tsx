import { NavLink } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { navFor } from "../../utils/permissions";

export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <>
      {open && <div className="fixed inset-0 z-30 bg-ink/40 lg:hidden" onClick={onClose} aria-hidden />}
      <aside
        className={`margin-rule fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-paper px-5 py-6 transition-transform lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="mb-8">
          <p className="font-serif text-3xl font-semibold leading-none text-bluink">Sổ điểm</p>
          <p className="mt-2 text-sm text-muted">Quản lý kết quả học tập</p>
        </div>
        <nav aria-label="Menu chính">
          <ul className="space-y-1">
            {navFor(user.role).map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `block rounded-sm px-3 py-2 text-sm transition-colors ${
                      isActive ? "bg-marker font-semibold text-ink" : "text-ink/80 hover:bg-rule"
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </aside>
    </>
  );
}
