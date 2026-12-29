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
        title="Chèn icon"
        className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-outline-variant text-lg text-on-surface-variant transition hover:bg-surface-low hover:text-on-surface disabled:cursor-not-allowed disabled:opacity-50"
      >
        😊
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
