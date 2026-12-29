'use client';

import { useEffect, useRef, useState } from 'react';

interface ChatEmojiPickerProps {
  onSelect: (emoji: string) => void;
  disabled?: boolean;
  align?: 'left' | 'right';
}

const EMOJI_GROUPS = [
  {
    label: 'Biểu cảm',
    emojis: ['😀', '😄', '😊', '🥰', '😂', '😅', '😉', '😍', '🤔', '😮', '😢', '🙏'],
  },
  {
    label: 'Tương tác',
    emojis: ['👍', '👎', '👏', '🙌', '🤝', '👌', '✌️', '❤️', '🔥', '⭐', '✅', '🎉'],
  },
  {
    label: 'Đấu giá & Hỗ trợ',
    emojis: ['💰', '💵', '📦', '🚚', '🧾', '⏰', '❓', '💡', '📞', '💬', '🏷️', '✨'],
  },
];

export function ChatEmojiPicker({
  onSelect,
  disabled = false,
  align = 'left',
}: ChatEmojiPickerProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((current) => !current)}
        aria-label="Chọn biểu tượng cảm xúc"
        aria-expanded={open}
        title="Chọn biểu tượng cảm xúc"
        className={`inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full transition hover:bg-[#f0f2f5] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 ${
          open ? 'bg-[#ebf5ff] text-[#0084ff]' : 'text-[#0084ff]'
        }`}
      >
        <svg className="h-[22px] w-[22px]" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm-3.5-9a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zm7 0a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zm-3.5 6.5c2.33 0 4.31-1.46 5.11-3.5H6.89c.8 2.04 2.78 3.5 5.11 3.5z" />
        </svg>
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label="Bảng chọn icon"
          className={`absolute bottom-12 z-20 w-64 rounded-2xl border border-outline-variant/80 bg-white p-3 shadow-xl ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          <div className="space-y-2.5">
            {EMOJI_GROUPS.map((group) => (
              <div key={group.label}>
                <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-on-surface-variant">
                  {group.label}
                </p>
                <div className="grid grid-cols-6 gap-1">
                  {group.emojis.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => {
                        onSelect(emoji);
                        setOpen(false);
                      }}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-lg transition hover:bg-surface-low focus-visible:outline-2 focus-visible:outline-primary"
                      aria-label={`Chèn icon ${emoji}`}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
