import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from 'lucide-react';
import clsx from 'clsx';

/**
 * UPDATE_MEDIA_01: xem ảnh/video ngay trong trang thay vì mở tab mới.
 * items: [{ url, type: 'IMAGE' | 'VIDEO' }]. Phím: ← → chuyển ảnh, Esc đóng. Bấm vào ảnh để phóng to.
 */
export default function Lightbox({ items, startIndex = 0, onClose }) {
  const [index, setIndex] = useState(startIndex);
  const [zoomed, setZoomed] = useState(false);
  const [origin, setOrigin] = useState('50% 50%');
  const total = items.length;
  const item = items[index];

  const go = (delta) => {
    setZoomed(false);
    setIndex((i) => (i + delta + total) % total);
  };

  // Giữ hàm đóng mới nhất trong ref để effect chỉ chạy một lần (khóa cuộn trang đúng lúc mở/đóng).
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') closeRef.current();
      else if (e.key === 'ArrowRight' && total > 1) go(1);
      else if (e.key === 'ArrowLeft' && total > 1) go(-1);
    };
    window.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
    // go chỉ dùng setState dạng hàm nên an toàn khi không nằm trong deps
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [total]);

  if (!item) return null;

  const toggleZoom = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setOrigin(
      `${((e.clientX - rect.left) / rect.width) * 100}% ${((e.clientY - rect.top) / rect.height) * 100}%`,
    );
    setZoomed((z) => !z);
  };

  const iconBtn = 'rounded-full bg-white/10 p-2.5 text-white hover:bg-white/20';

  return (
    <div
      className="fixed inset-0 z-[70] flex flex-col bg-black/95"
      role="dialog"
      aria-modal="true"
      aria-label="Xem ảnh"
    >
      <div className="flex items-center justify-between px-4 py-3 text-sm text-white/80">
        <span>{total > 1 ? `${index + 1} / ${total}` : ''}</span>
        <div className="flex gap-2">
          {item.type === 'IMAGE' && (
            <button
              className={iconBtn}
              onClick={() => {
                setOrigin('50% 50%');
                setZoomed((z) => !z);
              }}
              aria-label={zoomed ? 'Thu nhỏ' : 'Phóng to'}
            >
              {zoomed ? <ZoomOut className="h-5 w-5" /> : <ZoomIn className="h-5 w-5" />}
            </button>
          )}
          <button className={iconBtn} onClick={onClose} aria-label="Đóng">
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>
      <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden px-4 pb-6">
        <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />
        {item.type === 'VIDEO' ? (
          <video key={item.url} src={item.url} controls autoPlay className="relative max-h-full max-w-full" />
        ) : (
          <img
            key={item.url}
            src={item.url}
            alt=""
            onClick={toggleZoom}
            style={{ transformOrigin: origin }}
            className={clsx(
              'relative max-h-full max-w-full select-none object-contain transition-transform duration-200',
              zoomed ? 'scale-[2.2] cursor-zoom-out' : 'cursor-zoom-in',
            )}
          />
        )}
        {total > 1 && (
          <>
            <button
              className={clsx(iconBtn, 'absolute left-3 top-1/2 -translate-y-1/2')}
              onClick={() => go(-1)}
              aria-label="Ảnh trước"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>
            <button
              className={clsx(iconBtn, 'absolute right-3 top-1/2 -translate-y-1/2')}
              onClick={() => go(1)}
              aria-label="Ảnh tiếp theo"
            >
              <ChevronRight className="h-6 w-6" />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
