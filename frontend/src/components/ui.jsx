import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { X, Loader2, AlertTriangle, RotateCw } from 'lucide-react';
import clsx from 'clsx';
import { errorMessage } from '../lib/errors';
import { useToast } from '../store/toast';
import { useRealtime } from '../store/realtime';

export function Logo({ className }) {
  return (
    <Link to="/" className={clsx('flex items-center gap-2 font-bold text-ink', className)}>
      <svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden="true">
        <rect width="32" height="32" rx="7" fill="#1F3A5F" />
        <path
          d="M8 22V10l8 7 8-7v12"
          fill="none"
          stroke="#E8A33D"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="text-lg tracking-tight">MiniSocial</span>
    </Link>
  );
}

// BG_MEDIA_01: trước đây chỉ thử lại 6 lần x 1,2 giây (~7 giây) rồi bỏ cuộc vĩnh viễn.
// Nay thử lại giãn dần, tổng khoảng 30 giây.
const RETRY_DELAYS_MS = [1000, 2000, 3000, 5000, 8000, 12000];

/** Ảnh có thể chưa sẵn sàng hoặc mạng chập chờn -> thử tải lại giãn dần, hết lượt thì hiện `fallback`. */
export function RetryImage({ src, alt = '', className, style, fallback, ...rest }) {
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  const timer = useRef(null);
  useEffect(() => {
    setAttempt(0);
    setFailed(false);
    return () => clearTimeout(timer.current);
  }, [src]);
  if (!src) return null;
  const url = attempt ? `${src}${src.includes('?') ? '&' : '?'}r=${attempt}` : src;
  if (failed) {
    return (
      fallback ?? (
        <div
          className={clsx('bg-ink-50', className)}
          style={style}
          role="img"
          aria-label="Không tải được ảnh"
        />
      )
    );
  }
  return (
    <img
      src={url}
      alt={alt}
      loading="lazy"
      className={className}
      style={style}
      {...rest}
      onError={() => {
        if (attempt < RETRY_DELAYS_MS.length) {
          timer.current = setTimeout(() => setAttempt((a) => a + 1), RETRY_DELAYS_MS[attempt]);
        } else {
          setFailed(true);
        }
      }}
    />
  );
}

export function Avatar({ user, size = 40, showOnline = false, className }) {
  const online = useRealtime((s) => (user?.id ? s.online.has(user.id) : false));
  const initials = (user?.full_name || '?')
    .split(' ')
    .filter(Boolean)
    .slice(-2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
  const initialsBadge = (
    <span
      className="flex h-full w-full items-center justify-center rounded-full bg-ink-100 font-semibold text-ink"
      style={{ fontSize: size * 0.38 }}
    >
      {initials}
    </span>
  );
  return (
    <span className={clsx('relative inline-flex shrink-0', className)} style={{ width: size, height: size }}>
      {user?.avatar_url ? (
        <RetryImage
          src={user.avatar_url}
          alt={user.full_name}
          className="h-full w-full rounded-full object-cover"
          fallback={initialsBadge}
        />
      ) : (
        initialsBadge
      )}
      {showOnline && online && (
        <span
          className="absolute bottom-0 right-0 rounded-full border-2 border-white bg-success"
          style={{ width: size * 0.3, height: size * 0.3 }}
          title="Đang hoạt động"
        />
      )}
    </span>
  );
}

export function Spinner({ className }) {
  return <Loader2 className={clsx('h-5 w-5 animate-spin text-ink', className)} aria-label="Đang tải" />;
}

export function PageLoader() {
  return (
    <div className="flex justify-center py-16">
      <Spinner className="h-7 w-7" />
    </div>
  );
}

export function EmptyState({ icon: Icon, title, children, action }) {
  return (
    <div className="card flex flex-col items-center px-6 py-12 text-center">
      {Icon && <Icon className="mb-3 h-10 w-10 text-ink/40" />}
      <p className="font-semibold text-text">{title}</p>
      {children && <p className="mt-1 max-w-sm text-sm text-muted">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/** Khối báo lỗi khi tải dữ liệu thất bại (mất mạng, lỗi máy chủ...) kèm nút thử lại. */
export function ErrorState({ error, onRetry, title = 'Không tải được dữ liệu' }) {
  return (
    <div role="alert" className="card flex flex-col items-center px-6 py-10 text-center">
      <AlertTriangle className="mb-3 h-10 w-10 text-danger/70" aria-hidden="true" />
      <p className="font-semibold text-text">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-muted">{errorMessage(error)}</p>
      {onRetry && (
        <button className="btn-ghost mt-4" onClick={() => onRetry()}>
          <RotateCw className="h-4 w-4" /> Thử lại
        </button>
      )}
    </div>
  );
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function focusablesIn(root) {
  return Array.from(root.querySelectorAll(FOCUSABLE)).filter(
    (el) => window.getComputedStyle(el).display !== 'none' && !el.closest('[aria-hidden="true"]'),
  );
}

// Các lớp phủ (hộp thoại, trình xem ảnh) đang mở, theo thứ tự mở: chỉ lớp trên cùng nhận phím.
const openLayers = [];

/**
 * Đăng ký một lớp phủ đang mở; `onKeyDown` chỉ được gọi khi lớp này nằm trên cùng.
 * Nhờ vậy Escape trong hộp xác nhận không đóng luôn hộp thoại / trình xem ảnh phía dưới.
 */
export function useLayerKeydown(active, onKeyDown) {
  const handlerRef = useRef(onKeyDown);
  handlerRef.current = onKeyDown;
  useEffect(() => {
    if (!active) return undefined;
    const token = {};
    openLayers.push(token);
    const onKey = (e) => {
      if (openLayers[openLayers.length - 1] === token) handlerRef.current(e);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      openLayers.splice(openLayers.indexOf(token), 1);
    };
  }, [active]);
}

export function Modal({ open, onClose, title, children, wide }) {
  const dialogRef = useRef(null);
  useLayerKeydown(open, (e) => e.key === 'Escape' && onClose());
  // Ghi nhớ phần tử đang có con trỏ lúc mở (trước khi autoFocus bên trong kịp chuyển con trỏ đi).
  const openerRef = useRef(null);
  if (!open) openerRef.current = null;
  else if (openerRef.current === null) openerRef.current = document.activeElement;

  // Khóa cuộn trang phía sau khi hộp thoại mở; khôi phục giá trị cũ để hộp thoại lồng nhau vẫn đúng.
  useEffect(() => {
    if (!open) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);
  useEffect(() => {
    if (!open) return undefined;
    const dialog = dialogRef.current;
    if (dialog && !dialog.contains(document.activeElement)) dialog.focus();
    const opener = openerRef.current;
    return () => {
      // Trả con trỏ về nút đã mở hộp thoại (nếu nút đó còn trên trang).
      if (opener?.isConnected && typeof opener.focus === 'function') opener.focus();
    };
  }, [open]);
  // Giữ phím Tab / Shift+Tab chạy vòng trong hộp thoại, không lọt ra trang phía sau.
  const trapTab = (e) => {
    if (e.key !== 'Tab' || !dialogRef.current) return;
    const items = focusablesIn(dialogRef.current);
    if (!items.length) {
      e.preventDefault();
      return;
    }
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    if (e.shiftKey && (active === first || active === dialogRef.current)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  };
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink-900/40 p-0 sm:items-center sm:p-4">
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        onKeyDown={trapTab}
        className={clsx(
          'relative max-h-[90vh] w-full overflow-y-auto rounded-t-2xl bg-white shadow-xl outline-none sm:rounded-2xl',
          wide ? 'sm:max-w-2xl' : 'sm:max-w-md',
        )}
      >
        <div className="sticky top-0 flex items-center justify-between border-b border-line bg-white px-5 py-3.5">
          <h2 className="font-semibold">{title}</h2>
          <button onClick={onClose} className="rounded-full p-1.5 hover:bg-ink-50" aria-label="Đóng">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export function Toaster() {
  const { items, dismiss } = useToast();
  return (
    <div className="fixed bottom-20 right-4 z-[60] flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2 lg:bottom-4">
      {items.map((t) => (
        <div
          key={t.id}
          role="status"
          className={clsx(
            'flex items-start gap-3 rounded-xl px-4 py-3 text-sm shadow-lg',
            t.tone === 'error' && 'bg-danger text-white',
            t.tone === 'success' && 'bg-success text-white',
            t.tone === 'info' && 'bg-ink text-white',
          )}
        >
          <span className="flex-1">{t.text}</span>
          <button onClick={() => dismiss(t.id)} aria-label="Đóng thông báo">
            <X className="h-4 w-4 opacity-70" />
          </button>
        </div>
      ))}
    </div>
  );
}

export function LoadMore({ query }) {
  if (!query.hasNextPage) return null;
  return (
    <div className="flex justify-center py-4">
      <button className="btn-ghost" onClick={() => query.fetchNextPage()} disabled={query.isFetchingNextPage}>
        {query.isFetchingNextPage ? <Spinner className="h-4 w-4" /> : 'Xem thêm'}
      </button>
    </div>
  );
}

export function UserLink({ user, className }) {
  if (!user) return null;
  return (
    <Link to={`/u/${user.id}`} className={clsx('font-semibold hover:underline', className)}>
      {user.full_name}
    </Link>
  );
}

export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="flex gap-1 overflow-x-auto overflow-y-hidden border-b border-line" role="tablist">
      {tabs.map((t) => (
        <button
          key={t.value}
          role="tab"
          aria-selected={value === t.value}
          onClick={() => onChange(t.value)}
          className={clsx(
            '-mb-px whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-medium',
            value === t.value ? 'border-amber text-ink' : 'border-transparent text-muted hover:text-text',
          )}
        >
          {t.label}
          {t.count ? (
            <span className="ml-1.5 rounded-full bg-amber px-1.5 text-xs text-ink-900">{t.count}</span>
          ) : null}
        </button>
      ))}
    </div>
  );
}
