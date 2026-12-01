import { Component, type ErrorInfo, type ReactNode } from "react";

/** Lỗi khi vẽ giao diện không làm trắng cả trang. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(error, info.componentStack);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="mx-auto max-w-md px-4 py-24">
        <h1 className="text-2xl font-semibold">Trang gặp lỗi</h1>
        <p className="mt-2 text-muted">Có sự cố khi hiển thị trang. Tải lại trang để thử lần nữa.</p>
        <button
          onClick={() => window.location.reload()}
          className="mt-4 min-h-10 rounded-sm bg-bluink px-4 text-sm font-medium text-white hover:bg-bluink-dark"
        >
          Tải lại trang
        </button>
      </div>
    );
  }
}
