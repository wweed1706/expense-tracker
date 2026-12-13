import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Cloud,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Moon,
  ShieldCheck,
  Sun,
  User,
} from 'lucide-react'
import { useState } from 'react'
import type { Theme } from '../hooks/useTheme'
import { SESSION_TIMEOUT_MINUTES } from '../utils/sessionTimeout'

interface AuthScreenProps {
  isConfigured: boolean
  sessionExpired?: boolean
  theme: Theme
  onToggleTheme: () => void
  onSignIn: (email: string, password: string) => Promise<{ error: string | null }>
  onSignUp: (
    email: string,
    password: string,
    fullName?: string,
  ) => Promise<{ error: string | null; needsEmailConfirm: boolean }>
  onResendConfirmation: (email: string) => Promise<{ error: string | null }>
}

export function AuthScreen({
  isConfigured,
  sessionExpired = false,
  theme,
  onToggleTheme,
  onSignIn,
  onSignUp,
  onResendConfirmation,
}: AuthScreenProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [resending, setResending] = useState(false)
  const [canResendEmail, setCanResendEmail] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [infoMessage, setInfoMessage] = useState<string | null>(null)

  const switchMode = (nextMode: 'signin' | 'signup') => {
    setMode(nextMode)
    setErrorMessage(null)
    setInfoMessage(null)
    setCanResendEmail(false)
  }

  const handleResend = async () => {
    const trimmedEmail = email.trim()
    if (!trimmedEmail) {
      setErrorMessage('Vui lòng nhập email để gửi lại link xác nhận.')
      return
    }
    setResending(true)
    setErrorMessage(null)
    try {
      const res = await onResendConfirmation(trimmedEmail)
      if (res.error) {
        setErrorMessage(res.error)
      } else {
        setInfoMessage(
          'Đã gửi lại email xác nhận! Hãy kiểm tra cả hộp thư Spam / Quảng cáo.',
        )
      }
    } finally {
      setResending(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage(null)
    setInfoMessage(null)

    const trimmedEmail = email.trim()
    if (!trimmedEmail) {
      setErrorMessage('Vui lòng nhập địa chỉ email.')
      return
    }
    if (password.length < 6) {
      setErrorMessage('Mật khẩu cần tối thiểu 6 ký tự.')
      return
    }
    if (mode === 'signup' && password !== confirmPassword) {
      setErrorMessage('Mật khẩu nhập lại không khớp.')
      return
    }

    setSubmitting(true)
    try {
      if (mode === 'signin') {
        const res = await onSignIn(trimmedEmail, password)
        if (res.error) {
          setErrorMessage(res.error)
          if (res.error.includes('chưa xác nhận email')) {
            setCanResendEmail(true)
          }
        }
      } else {
        const res = await onSignUp(trimmedEmail, password, fullName)
        if (res.error) {
          setErrorMessage(res.error)
          if (res.error.includes('đã được đăng ký')) {
            setCanResendEmail(true)
          }
        } else if (res.needsEmailConfirm) {
          setInfoMessage(
            'Đã tạo tài khoản thành công! Vui lòng mở hộp thư (kiểm tra cả mục Spam) để xác nhận rồi quay lại đăng nhập.',
          )
          setCanResendEmail(true)
          setMode('signin')
          setPassword('')
          setConfirmPassword('')
        }
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="claret-room flex min-h-screen items-center justify-center p-4 sm:p-6">
      <div className="claret-shell relative w-full max-w-[980px] overflow-hidden rounded-[32px] p-4 sm:p-6">
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
          title={theme === 'dark' ? 'Giao diện sáng' : 'Giao diện tối'}
          className="absolute top-5 right-5 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-[var(--edge-card)] bg-[var(--soft-2)] text-[var(--ink)] transition hover:bg-[var(--soft-3)]"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left Claret Hero Panel */}
          <div className="claret-dock flex flex-col justify-between rounded-[26px] p-6 text-[var(--on-dock)] sm:p-8 lg:col-span-5">
            <div>
              <div className="inline-flex items-center gap-3">
                <div className="h-11 w-11 overflow-hidden rounded-[13px] shadow-md shadow-black/35">
                  <img
                    src="/icon-192.png"
                    alt="ExpenseFlow"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div>
                  <p className="text-base font-semibold tracking-tight text-white">
                    ExpenseFlow
                  </p>
                  <p className="text-xs text-white/65">Claret Personal Finance</p>
                </div>
              </div>

              <h1 className="mt-8 text-[28px] font-medium leading-tight tracking-[-0.6px] text-white sm:text-[32px]">
                Quản lý tài chính{' '}
                <em className="font-serif-accent text-[1.12em] text-[#ff9bb5]">
                  an toàn
                </em>{' '}
                trên đám mây
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-white/75">
                Đăng nhập tài khoản cá nhân để theo dõi thu chi, ngân sách và mục tiêu tiết
                kiệm đồng bộ trực tiếp trên Supabase ở mọi thiết bị.
              </p>
            </div>

            <div className="mt-8 space-y-3 border-t border-white/15 pt-5 text-xs text-white/80">
              <div className="flex items-center gap-2.5">
                <Cloud className="h-4 w-4 shrink-0 text-[#ff9bb5]" />
                <span>Dữ liệu lưu trực tiếp lên Supabase, không phụ thuộc trình duyệt</span>
              </div>
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#ff9bb5]" />
                <span>Bảo vệ bằng Row Level Security — chỉ bạn xem được dữ liệu của mình</span>
              </div>
            </div>
          </div>

          {/* Right Auth Form Card */}
          <div className="claret-card flex flex-col justify-center rounded-[26px] p-6 sm:p-8 lg:col-span-7">
            {!isConfigured ? (
              <div className="space-y-3">
                <h2 className="text-xl font-semibold text-[var(--ink)]">
                  Chưa cấu hình kết nối Supabase
                </h2>
                <p className="text-sm text-[var(--muted)]">
                  Ứng dụng yêu cầu biến môi trường{' '}
                  <code className="rounded bg-[var(--soft-2)] px-1.5 py-0.5 text-[var(--ink)]">
                    VITE_SUPABASE_URL
                  </code>{' '}
                  và{' '}
                  <code className="rounded bg-[var(--soft-2)] px-1.5 py-0.5 text-[var(--ink)]">
                    VITE_SUPABASE_ANON_KEY
                  </code>{' '}
                  để đăng nhập và lưu dữ liệu.
                </p>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--soft)] p-1">
                  <button
                    type="button"
                    onClick={() => switchMode('signin')}
                    className={`flex-1 rounded-full py-2 text-xs font-semibold transition ${
                      mode === 'signin'
                        ? 'bg-[var(--brand)] text-white shadow-sm'
                        : 'text-[var(--muted)] hover:text-[var(--ink)]'
                    }`}
                  >
                    Đăng nhập
                  </button>
                  <button
                    type="button"
                    onClick={() => switchMode('signup')}
                    className={`flex-1 rounded-full py-2 text-xs font-semibold transition ${
                      mode === 'signup'
                        ? 'bg-[var(--brand)] text-white shadow-sm'
                        : 'text-[var(--muted)] hover:text-[var(--ink)]'
                    }`}
                  >
                    Tạo tài khoản
                  </button>
                </div>

                <div className="mt-6">
                  <h2 className="text-[22px] font-medium tracking-[-0.4px] text-[var(--ink)]">
                    {mode === 'signin' ? (
                      <>
                        Chào mừng{' '}
                        <em className="font-serif-accent text-[1.12em] text-[var(--brand)]">
                          trở lại
                        </em>
                      </>
                    ) : (
                      <>
                        Tạo tài khoản{' '}
                        <em className="font-serif-accent text-[1.12em] text-[var(--brand)]">
                          mới
                        </em>
                      </>
                    )}
                  </h2>
                  <p className="mt-1 text-xs text-[var(--muted)]">
                    {mode === 'signin'
                      ? 'Nhập email và mật khẩu để truy cập bảng điều khiển tài chính.'
                      : 'Đăng ký miễn phí để bắt đầu quản lý thu chi trực tiếp trên Supabase.'}
                  </p>
                </div>

                {sessionExpired && !errorMessage && !infoMessage && (
                  <div
                    role="status"
                    className="mt-4 flex items-start gap-2 rounded-[16px] border border-[var(--line-2)] bg-[var(--soft-2)] px-4 py-2.5 text-xs font-medium text-[var(--ink-2)]"
                  >
                    <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand)]" />
                    <span>
                      Phiên đăng nhập đã hết hạn sau {SESSION_TIMEOUT_MINUTES} phút không thao tác. Vui lòng đăng nhập lại.
                    </span>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
                  {mode === 'signup' && (
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-[var(--ink-2)]">
                        Tên hiển thị (tùy chọn)
                      </label>
                      <div className="relative">
                        <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
                        <input
                          type="text"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Ví dụ: Minh Tuấn"
                          autoComplete="name"
                          className="h-11 w-full rounded-full border border-[var(--line)] bg-[var(--soft)] pl-10 pr-4 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--brand)] focus:outline-none"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[var(--ink-2)]">
                      Email
                    </label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="ban@example.com"
                        autoComplete="email"
                        className="h-11 w-full rounded-full border border-[var(--line)] bg-[var(--soft)] pl-10 pr-4 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--brand)] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[var(--ink-2)]">
                      Mật khẩu
                    </label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Tối thiểu 6 ký tự"
                        autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                        className="h-11 w-full rounded-full border border-[var(--line)] bg-[var(--soft)] pl-10 pr-11 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--brand)] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                        className="absolute top-1/2 right-2.5 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-[var(--muted)] transition hover:bg-[var(--soft-2)] hover:text-[var(--ink)]"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {mode === 'signup' && (
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-[var(--ink-2)]">
                        Nhập lại mật khẩu
                      </label>
                      <div className="relative">
                        <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          minLength={6}
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Nhập lại mật khẩu"
                          autoComplete="new-password"
                          className="h-11 w-full rounded-full border border-[var(--line)] bg-[var(--soft)] pl-10 pr-4 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--brand)] focus:outline-none"
                        />
                      </div>
                    </div>
                  )}

                  {errorMessage && (
                    <div
                      role="alert"
                      className="rounded-[16px] bg-[var(--red-bg)] px-4 py-2.5 text-xs font-medium text-[var(--red)]"
                    >
                      {errorMessage}
                    </div>
                  )}

                  {infoMessage && (
                    <div
                      role="status"
                      className="flex items-start gap-2 rounded-[16px] bg-[var(--green-bg)] px-4 py-2.5 text-xs font-medium text-[var(--green)]"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{infoMessage}</span>
                    </div>
                  )}

                  {canResendEmail && (
                    <button
                      type="button"
                      disabled={resending}
                      onClick={() => void handleResend()}
                      className="w-full rounded-full border border-[var(--line-2)] bg-[var(--soft)] px-4 py-2 text-xs font-medium text-[var(--ink-2)] transition hover:bg-[var(--soft-2)] disabled:opacity-60"
                    >
                      {resending
                        ? 'Đang gửi lại email xác nhận...'
                        : 'Chưa nhận được mail? Gửi lại email xác nhận'}
                    </button>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[var(--brand)] px-5 text-sm font-medium text-white shadow-md shadow-[var(--brand)]/25 transition hover:brightness-110 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>
                          {mode === 'signin' ? 'Đang đăng nhập...' : 'Đang tạo tài khoản...'}
                        </span>
                      </>
                    ) : (
                      <>
                        <span>
                          {mode === 'signin' ? 'Đăng nhập vào bảng điều khiển' : 'Tạo tài khoản'}
                        </span>
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
