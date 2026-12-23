import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Maximize, Minimize, X, ZoomIn, ZoomOut } from 'lucide-react';
import clsx from 'clsx';
import { useLayerKeydown } from './ui';

const SWIPE_PX = 50;

/** Đang gõ trong ô nhập (ví dụ ô bình luận ở khung bên phải) thì phím mũi tên không chuyển ảnh. */
const isTyping = (el) => el?.closest?.('input, textarea, select, [contenteditable="true"]');

/**
 * UPDATE_MEDIA_01: xem ảnh/video ngay trong trang thay vì mở tab mới.
 * items: [{ url, type: 'IMAGE' | 'VIDEO' }]. Phím: ← → chuyển ảnh, Esc đóng. Bấm vào ảnh để phóng to.
 * aside (tuỳ chọn): nội dung khung bên phải trên màn hình rộng, ví dụ bài viết và bình luận
 * (giống chế độ xem ảnh của Facebook). Trên điện thoại khung này ẩn, vuốt ngang để chuyển ảnh.
 */
export default function Lightbox({ items, startIndex = 0, onClose, aside }) {
  const [index, setIndex] = useState(startIndex);
  const [zoomed, setZoomed] = useState(false);
  const [origin, setOrigin] = useState('50% 50%');
  const [fullscreen, setFullscreen] = useState(false);
  const rootRef = useRef(null);
  const stageRef = useRef(null);
  const touchX = useRef(null);
  const total = items.length;
  const item = items[index];

  const go = (delta) => {
    setZoomed(false);
    setIndex((i) => (i + delta + total) % total);
  };

  useLayerKeydown(true, (e) => {
    if (e.key === 'Escape') {
      // Đang toàn màn hình thì trình duyệt tự thoát toàn màn hình trước.
      if (!document.fullscreenElement) onClose();
    } else if (total > 1 && !isTyping(e.target)) {
      if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
    }
  });

  // Khóa cuộn trang, đưa con trỏ vào trình xem và trả lại chỗ cũ khi đóng.
  useEffect(() => {
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const opener = document.activeElement;
    rootRef.current?.focus();
    const onFullscreen = () => setFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onFullscreen);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener('fullscreenchange', onFullscreen);
      if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
      if (opener?.isConnected && typeof opener.focus === 'function') opener.focus();
    };
  }, []);

  if (!item) return null;

  const toggleZoom = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setOrigin(
      `${((e.clientX - rect.left) / rect.width) * 100}% ${((e.clientY - rect.top) / rect.height) * 100}%`,
    );
    setZoomed((z) => !z);
  };

  const toggleFullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    else stageRef.current?.requestFullscreen?.().catch(() => {});
  };
  const canFullscreen = typeof document !== 'undefined' && document.fullscreenEnabled;

  const onTouchStart = (e) => {
    touchX.current = e.touches.length === 1 ? e.touches[0].clientX : null;
  };
  const onTouchEnd = (e) => {
    if (touchX.current === null || zoomed || total < 2) return;
    const dx = e.changedTouches[0].clientX - touchX.current;
    touchX.current = null;
    if (Math.abs(dx) >= SWIPE_PX) go(dx < 0 ? 1 : -1);
  };

  const iconBtn = 'rounded-full bg-white/10 p-2.5 text-white hover:bg-white/20';

  return (
    <div
      ref={rootRef}
      tabIndex={-1}
      className="fixed inset-0 z-40 flex bg-black/95 outline-none"
      role="dialog"
      aria-modal="true"
      aria-label="Xem ảnh"
    >
      <div ref={stageRef} className="flex min-w-0 flex-1 flex-col bg-black/95">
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
            {canFullscreen && (
              <button
                className={iconBtn}
                onClick={toggleFullscreen}
                aria-label={fullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'}
              >
                {fullscreen ? <Minimize className="h-5 w-5" /> : <Maximize className="h-5 w-5" />}
              </button>
            )}
            <button className={iconBtn} onClick={onClose} aria-label="Đóng">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
        <div
          className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden px-4 pb-6"
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
        >
          <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />
          {item.type === 'VIDEO' ? (
            <video
              key={item.url}
              src={item.url}
              controls
              autoPlay
              className="relative max-h-full max-w-full"
            />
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
      {aside && (
        <aside
          className="hidden w-[380px] shrink-0 flex-col overflow-y-auto bg-white lg:flex"
          aria-label="Bài viết"
        >
          {aside}
        </aside>
      )}
    </div>
  );
}
