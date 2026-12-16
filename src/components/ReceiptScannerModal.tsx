import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Loader2,
  Sparkles,
  Upload,
  X,
} from 'lucide-react'
import { useRef, useState } from 'react'
import { getDefaultWalletId } from '../data/mockData'
import { getApiAuthHeaders } from '../lib/supabase'
import type { CategoryMeta, Transaction, Wallet } from '../types/transaction'
import { formatCurrency } from '../utils/format'

interface ReceiptScannerModalProps {
  isOpen: boolean
  categories: CategoryMeta[]
  wallets: Wallet[]
  onClose: () => void
  onConfirmExtracted: (draft: Omit<Transaction, 'id'>) => void
}

interface ExtractedReceipt {
  title: string
  amount: number
  date: string
  category: string
  note?: string
}

async function compressImageToBase64(
  file: File,
  maxDimension = 1280,
): Promise<{ base64: string; mimeType: string; previewUrl: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Không thể đọc file ảnh.'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('File không phải là ảnh hợp lệ.'))
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height))
        const w = Math.max(1, Math.round(img.width * scale))
        const h = Math.max(1, Math.round(img.height * scale))
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          reject(new Error('Trình duyệt không hỗ trợ xử lý ảnh.'))
          return
        }
        ctx.drawImage(img, 0, 0, w, h)
        const dataUrl = canvas.toDataURL('image/jpeg', 0.82)
        const base64 = dataUrl.split(',')[1] ?? ''
        resolve({ base64, mimeType: 'image/jpeg', previewUrl: dataUrl })
      }
      img.src = String(reader.result)
    }
    reader.readAsDataURL(file)
  })
}

export function ReceiptScannerModal({
  isOpen,
  categories,
  wallets,
  onClose,
  onConfirmExtracted,
}: ReceiptScannerModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [scanning, setScanning] = useState(false)
  const [extracted, setExtracted] = useState<ExtractedReceipt | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [needsApiKey, setNeedsApiKey] = useState(false)

  if (!isOpen) return null

  const handleFileSelected = async (file: File | undefined) => {
    if (!file) return
    setErrorMessage(null)
    setNeedsApiKey(false)
    setExtracted(null)
    setScanning(true)

    try {
      const { base64, mimeType, previewUrl: url } = await compressImageToBase64(file)
      setPreviewUrl(url)

      const authHeaders = await getApiAuthHeaders()
      const res = await fetch('/api/ai/ocr', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          imageBase64: base64,
          mimeType,
          categories: categories.map((c) => ({
            id: c.id,
            label: c.label,
            type: c.type,
          })),
          today: new Date().toISOString().slice(0, 10),
        }),
      })

      const data = (await res.json()) as ExtractedReceipt & {
        code?: string
        error?: string
      }

      if (!res.ok) {
        if (data.code === 'AI_NOT_CONFIGURED' || data.code === 'VISION_NOT_SUPPORTED') {
          setNeedsApiKey(true)
        }
        setErrorMessage(data.error || 'Không thể quét hóa đơn lúc này.')
        return
      }

      setExtracted(data)
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Không thể kết nối API quét hóa đơn (cần chạy trên Vercel hoặc cấu hình AI_API_KEY).',
      )
    } finally {
      setScanning(false)
    }
  }

  const handleConfirm = () => {
    if (!extracted) return
    onConfirmExtracted({
      title: extracted.title,
      amount: extracted.amount,
      type: 'expense',
      category: extracted.category,
      walletId: getDefaultWalletId(wallets),
      date: extracted.date,
      note: extracted.note,
    })
    onClose()
  }

  return (
    <div
      className="claret-backdrop-enter fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="receipt-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="claret-modal claret-modal-enter max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-[30px] p-6">
        <div className="flex items-center justify-between">
          <h2
            id="receipt-modal-title"
            className="text-[20px] font-medium tracking-[-0.4px] text-[var(--ink)]"
          >
            Quét ảnh{' '}
            <em className="font-serif-accent text-[1.12em] text-[var(--brand)]">
              hóa đơn
            </em>
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--soft)] text-[var(--muted)] hover:bg-[var(--soft-2)] hover:text-[var(--ink)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-1 text-xs text-[var(--muted)]">
          Chụp hoặc tải ảnh hóa đơn siêu thị, quán ăn, biên lai chuyển khoản để AI tự
          bóc tách số tiền & danh mục.
        </p>

        <div className="mt-4">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={(e) => void handleFileSelected(e.target.files?.[0])}
            className="hidden"
          />

          <button
            type="button"
            disabled={scanning}
            onClick={() => fileInputRef.current?.click()}
            className="flex w-full flex-col items-center justify-center gap-2 rounded-[22px] border-2 border-dashed border-[var(--line-2)] bg-[var(--soft)] p-6 text-center transition hover:border-[var(--brand)] hover:bg-[var(--soft-2)] disabled:opacity-60"
          >
            {previewUrl ? (
              <img
                src={previewUrl}
                alt="Ảnh hóa đơn"
                className="max-h-44 rounded-2xl object-contain shadow-sm"
              />
            ) : (
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--brand-soft)] text-[var(--brand)]">
                <Camera className="h-6 w-6" />
              </div>
            )}
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ink)]">
              <Upload className="h-3.5 w-3.5 text-[var(--brand)]" />
              <span>
                {previewUrl ? 'Chọn hoặc chụp ảnh khác' : 'Chọn ảnh / Chụp hóa đơn'}
              </span>
            </div>
            <span className="text-[11px] text-[var(--muted)]">
              Tự động nén ảnh trước khi gửi AI Vision
            </span>
          </button>
        </div>

        {scanning && (
          <div className="mt-4 flex items-center justify-center gap-2 rounded-[16px] bg-[var(--brand-soft)] py-3 text-xs font-semibold text-[var(--brand)]">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>AI đang đọc nội dung hóa đơn...</span>
          </div>
        )}

        {errorMessage && (
          <div className="mt-4 space-y-2 rounded-[18px] bg-[var(--red-bg)] p-3.5 text-xs text-[var(--red)]">
            <div className="flex items-start gap-2 font-semibold">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
            {needsApiKey && (
              <ol className="list-inside list-decimal space-y-1 pl-1 text-[11px] text-[var(--ink-2)]">
                <li>
                  Lấy khóa miễn phí tại{' '}
                  <a
                    href="https://aistudio.google.com/apikey"
                    target="_blank"
                    rel="noreferrer"
                    className="font-semibold text-[var(--brand)] underline"
                  >
                    Google AI Studio (Gemini Free)
                  </a>
                </li>
                <li>
                  Vào Vercel Project Settings → Environment Variables, thêm{' '}
                  <code>AI_PROVIDER=gemini</code>, <code>AI_API_KEY=...</code>,{' '}
                  <code>AI_MODEL=gemini-2.5-flash</code>.
                </li>
                <li>Redeploy 1 lần để kích hoạt quét hóa đơn tự động.</li>
              </ol>
            )}
          </div>
        )}

        {extracted && (
          <div className="mt-4 space-y-3 rounded-[20px] border border-[var(--line)] bg-[var(--soft)] p-4">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--green)]">
              <CheckCircle2 className="h-4 w-4" />
              <span>Đã trích xuất thành công</span>
            </div>

            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-[var(--muted)]">Tiêu đề</span>
                <span className="font-semibold text-[var(--ink)]">{extracted.title}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[var(--muted)]">Số tiền</span>
                <span className="font-bold tabular-nums text-[var(--brand)]">
                  {formatCurrency(extracted.amount)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[var(--muted)]">Ngày</span>
                <span className="tabular-nums text-[var(--ink)]">{extracted.date}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[var(--muted)]">Danh mục</span>
                <span className="font-medium text-[var(--ink)]">
                  {categories.find((c) => c.id === extracted.category)?.label ??
                    extracted.category}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleConfirm}
              className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full bg-[var(--brand)] px-4 text-xs font-semibold text-white shadow-md shadow-[var(--brand)]/25 transition hover:brightness-110"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Kiểm tra & Lưu giao dịch</span>
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
