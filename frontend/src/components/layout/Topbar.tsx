import { Link } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { ROLE_LABEL } from "../../utils/permissions";
import { Badge } from "../ui/Badge";
import { Button } from "../ui/Button";

export function Topbar({ onMenu }: { onMenu: () => void }) {
  const { user, signOut } = useAuth();
  if (!user) return null;

  return (
    <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-rule-strong bg-paper/95 px-4 py-3 backdrop-blur sm:px-8">
      <button
        type="button"
        onClick={onMenu}
        className="inline-flex size-10 items-center justify-center rounded-sm border border-rule-strong bg-sheet lg:hidden"
        aria-label="Mở menu"
      >
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      </button>
      <div className="ml-auto flex items-center gap-3">
        <div className="hidden text-right sm:block">
          <p className="text-sm font-medium leading-tight">{user.username}</p>
          <p className="text-xs text-muted">{user.email}</p>
        </div>
        <Badge tone="info">{ROLE_LABEL[user.role]}</Badge>
        <Link to="/change-password" className="hidden text-sm text-bluink underline-offset-4 hover:underline sm:inline">
          Đổi mật khẩu
        </Link>
        <Button variant="secondary" onClick={signOut}>
          Đăng xuất
        </Button>
      </div>
    </header>
  );
}
