import { useEffect, useRef, useState } from 'react';
import { ThumbsUp } from 'lucide-react';
import clsx from 'clsx';
import { REACTIONS, REACTION_KEYS } from '../lib/reactions';

const HOVER_OPEN_MS = 450;
const HOVER_CLOSE_MS = 250;
const LONG_PRESS_MS = 500;

/**
 * Nút Thích kiểu Facebook. Bấm: Thích / gỡ cảm xúc đang có. Rê chuột (máy tính), nhấn giữ (điện thoại)
 * hoặc phím ↑ (bàn phím) để mở thanh chọn 6 cảm xúc.
 * onReact(reaction): gửi cảm xúc muốn chọn; chọn lại đúng cảm xúc đang có nghĩa là gỡ.
 */
export default function ReactionButton({ value, onReact, className }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const hoverTimer = useRef(null);
  const pressTimer = useRef(null);
  const longPressed = useRef(false);
  const info = value ? REACTIONS[value] : null;

  useEffect(() => () => (clearTimeout(hoverTimer.current), clearTimeout(pressTimer.current)), []);

  // Chạm hoặc bấm ra ngoài thì đóng thanh chọn (trên điện thoại không có sự kiện rời chuột).
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => !rootRef.current?.contains(e.target) && setOpen(false);
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open]);

  const later = (fn, ms) => {
    clearTimeout(hoverTimer.current);
    hoverTimer.current = setTimeout(fn, ms);
  };
  const choose = (reaction) => {
    setOpen(false);
    onReact(reaction);
  };

  return (
    <div
      ref={rootRef}
      className="relative"
      onMouseEnter={() => later(() => setOpen(true), HOVER_OPEN_MS)}
      onMouseLeave={() => later(() => setOpen(false), HOVER_CLOSE_MS)}
    >
      {open && (
        <div
          role="toolbar"
          aria-label="Chọn cảm xúc"
          className="absolute bottom-full left-0 z-20 mb-1 flex gap-1 rounded-full border border-line bg-white px-2 py-1 shadow-lg"
          onKeyDown={(e) => e.key === 'Escape' && (e.stopPropagation(), setOpen(false))}
        >
          {REACTION_KEYS.map((k) => (
            <button
              key={k}
              type="button"
              className={clsx(
                'rounded-full p-0.5 text-2xl leading-none transition-transform hover:scale-125 focus:scale-125',
                value === k && 'bg-ink-50',
              )}
              title={REACTIONS[k].label}
              aria-label={REACTIONS[k].label}
              aria-pressed={value === k}
              onClick={() => choose(k)}
            >
              <span aria-hidden="true">{REACTIONS[k].emoji}</span>
            </button>
          ))}
        </div>
      )}
      <button
        type="button"
        className={clsx(
          'btn w-full select-none rounded-lg font-medium hover:bg-paper',
          info ? info.color : 'text-muted',
          className,
        )}
        aria-pressed={!!value}
        aria-haspopup="true"
        onClick={() => {
          if (longPressed.current) {
            longPressed.current = false;
            return;
          }
          choose(value || 'LIKE');
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowUp') {
            e.preventDefault();
            setOpen(true);
          }
        }}
        onTouchStart={() => {
          longPressed.current = false;
          clearTimeout(pressTimer.current);
          pressTimer.current = setTimeout(() => {
            longPressed.current = true;
            setOpen(true);
          }, LONG_PRESS_MS);
        }}
        onTouchEnd={() => clearTimeout(pressTimer.current)}
        onTouchMove={() => clearTimeout(pressTimer.current)}
        onContextMenu={(e) => e.preventDefault()}
      >
        {info ? (
          <span aria-hidden="true" className="text-[18px] leading-none">
            {info.emoji}
          </span>
        ) : (
          <ThumbsUp className="h-[18px] w-[18px]" />
        )}
        {info ? info.label : 'Thích'}
      </button>
    </div>
  );
}
