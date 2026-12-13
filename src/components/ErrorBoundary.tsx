import { AlertTriangle, RefreshCw } from 'lucide-react'
import { Component, type ErrorInfo, type ReactNode } from 'react'

interface ErrorBoundaryProps {
  children: ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
  errorMessage: string | null
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: null,
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'Đã xảy ra lỗi không mong muốn.',
    }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[ExpenseFlow ErrorBoundary]', error, info.componentStack)
  }

  handleReload = () => {
    window.location.reload()
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children
    }

    return (
      <div className="claret-room flex min-h-screen items-center justify-center p-4">
        <div className="claret-card w-full max-w-md rounded-[28px] p-6 text-center sm:p-8">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--red-bg)] text-[var(--red)]">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-xl font-semibold text-[var(--ink)]">
            Đã có sự cố hiển thị
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-[var(--muted)]">
            Ứng dụng gặp lỗi bất ngờ nhưng dữ liệu của bạn trên Supabase vẫn an toàn.
            Hãy tải lại trang để tiếp tục.
          </p>
          {this.state.errorMessage && (
            <p className="mt-3 rounded-[14px] bg-[var(--soft)] px-3 py-2 text-[11px] text-[var(--ink-2)]">
              {this.state.errorMessage}
            </p>
          )}
          <button
            type="button"
            onClick={this.handleReload}
            className="mt-5 inline-flex h-10 items-center gap-2 rounded-full bg-[var(--brand)] px-5 text-sm font-medium text-white shadow-md shadow-[var(--brand)]/25 transition hover:brightness-110"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Tải lại ứng dụng</span>
          </button>
        </div>
      </div>
    )
  }
}
