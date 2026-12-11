import type { InputHTMLAttributes } from 'react'
import {
  formatAmountWithCommas,
  sanitizeAmountDigits,
} from '../utils/format'

interface CurrencyInputProps
  extends Omit<
    InputHTMLAttributes<HTMLInputElement>,
    'type' | 'value' | 'onChange'
  > {
  value: string
  onValueChange: (rawDigits: string) => void
  showQuickThousand?: boolean
  showSuffix?: boolean
}

export function CurrencyInput({
  value,
  onValueChange,
  showQuickThousand = false,
  showSuffix = true,
  className = '',
  ...rest
}: CurrencyInputProps) {
  const formatted = formatAmountWithCommas(value)

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const clean = sanitizeAmountDigits(e.target.value)
    onValueChange(clean)
  }

  const handleAppendThousands = () => {
    if (!value) return
    const next = sanitizeAmountDigits(`${value}000`)
    onValueChange(next)
  }

  return (
    <div className="relative flex w-full items-center">
      <input
        {...rest}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={formatted}
        onChange={handleChange}
        className={`${className} ${
          showQuickThousand
            ? 'pr-24'
            : showSuffix
              ? 'pr-9'
              : ''
        }`}
      />

      {(showQuickThousand || showSuffix) && (
        <div className="absolute right-3 flex items-center gap-1.5">
          {showQuickThousand && value.length > 0 && value.length <= 9 && (
            <button
              type="button"
              onClick={handleAppendThousands}
              title="Nhân thêm 1,000"
              className="rounded-full bg-[var(--brand-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--brand)] transition hover:brightness-95"
            >
              +000
            </button>
          )}
          {showSuffix && (
            <span className="pointer-events-none text-xs font-semibold text-[var(--muted)]">
              ₫
            </span>
          )}
        </div>
      )}
    </div>
  )
}
