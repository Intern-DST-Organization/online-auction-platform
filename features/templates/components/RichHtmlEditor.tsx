'use client';

import { useEffect, useImperativeHandle, useRef, useState } from 'react';
import type { Ref } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import TextAlign from '@tiptap/extension-text-align';
import { Button, Input, Segmented, Tooltip } from 'antd';

export interface RichHtmlEditorHandle {
  insertToken: (token: string) => void;
}

interface RichHtmlEditorProps {
  ref?: Ref<RichHtmlEditorHandle>;
  value: string;
  onChange: (html: string) => void;
  minHeight?: number;
  placeholder?: string;
}

function normalizeInitialHtml(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '<p></p>';
  if (/<[a-z][\s\S]*>/i.test(trimmed)) return raw;
  return trimmed
    .split(/\n{2,}/)
    .map((block) => `<p>${block.replace(/\n/g, '<br />')}</p>`)
    .join('');
}

export function RichHtmlEditor({
  ref,
  value,
  onChange,
  minHeight = 220,
  placeholder = 'Nhập nội dung mẫu...',
}: RichHtmlEditorProps) {
  const [mode, setMode] = useState<'visual' | 'html'>('visual');
  const htmlTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const lastEmittedRef = useRef<string>(value);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
      }),
      TextAlign.configure({
        types: ['heading', 'paragraph'],
      }),
    ],
    content: normalizeInitialHtml(value),
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class:
          'prose prose-sm max-w-none px-3.5 py-3 text-sm text-[#1a1c1c] focus:outline-none [&_p]:mb-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_h2]:mb-2 [&_h2]:text-base [&_h2]:font-bold [&_h3]:mb-1.5 [&_h3]:text-sm [&_h3]:font-semibold [&_a]:text-[#006591] [&_a]:underline',
        style: `min-height: ${minHeight}px`,
        'data-placeholder': placeholder,
      },
    },
    onUpdate: ({ editor: instance }) => {
      const html = instance.getHTML();
      lastEmittedRef.current = html;
      onChange(html);
    },
  });

  useEffect(() => {
    if (!editor) return;
    if (value !== lastEmittedRef.current) {
      lastEmittedRef.current = value;
      editor.commands.setContent(normalizeInitialHtml(value), {
        emitUpdate: false,
      });
    }
  }, [editor, value]);

  useImperativeHandle(
    ref,
    () => ({
      insertToken: (token: string) => {
        if (mode === 'visual' && editor) {
          editor.chain().focus().insertContent(`${token} `).run();
          return;
        }
        const el = htmlTextareaRef.current;
        if (el) {
          const start = el.selectionStart ?? value.length;
          const end = el.selectionEnd ?? value.length;
          const next = `${value.slice(0, start)}${token}${value.slice(end)}`;
          lastEmittedRef.current = next;
          onChange(next);
          return;
        }
        const next = `${value}${value.endsWith(' ') || value === '' ? '' : ' '}${token}`;
        lastEmittedRef.current = next;
        onChange(next);
      },
    }),
    [editor, mode, onChange, value],
  );

  const handleModeChange = (nextMode: 'visual' | 'html') => {
    if (nextMode === 'visual' && editor) {
      editor.commands.setContent(normalizeInitialHtml(value), {
        emitUpdate: false,
      });
    }
    setMode(nextMode);
  };

  const handleSetLink = () => {
    if (!editor) return;
    const previousUrl = editor.getAttributes('link').href as string | undefined;
    const url = window.prompt('Nhập đường dẫn URL (hoặc để trống để bỏ link):', previousUrl ?? 'https://');
    if (url === null) return;
    if (url.trim() === '') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange('link').setLink({ href: url.trim() }).run();
  };

  return (
    <div className="overflow-hidden rounded-xl border border-[#bec8d2] bg-white focus-within:border-[#006591]">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e2e8f0] bg-[#f8fafc] px-2.5 py-2">
        <div className="flex flex-wrap items-center gap-1">
          <Tooltip title="In đậm">
            <Button
              size="small"
              type={editor?.isActive('bold') ? 'primary' : 'default'}
              disabled={mode === 'html' || !editor}
              onClick={() => editor?.chain().focus().toggleBold().run()}
              className="!min-w-[28px] !px-1.5 !font-bold"
            >
              B
            </Button>
          </Tooltip>
          <Tooltip title="In nghiêng">
            <Button
              size="small"
              type={editor?.isActive('italic') ? 'primary' : 'default'}
              disabled={mode === 'html' || !editor}
              onClick={() => editor?.chain().focus().toggleItalic().run()}
              className="!min-w-[28px] !px-1.5 !italic"
            >
              I
            </Button>
          </Tooltip>
          <Tooltip title="Gạch chân">
            <Button
              size="small"
              type={editor?.isActive('underline') ? 'primary' : 'default'}
              disabled={mode === 'html' || !editor}
              onClick={() => editor?.chain().focus().toggleUnderline().run()}
              className="!min-w-[28px] !px-1.5 !underline"
            >
              U
            </Button>
          </Tooltip>

          <span className="mx-1 h-4 w-px bg-[#d7dfe7]" />

          <Tooltip title="Tiêu đề lớn (H2)">
            <Button
              size="small"
              type={editor?.isActive('heading', { level: 2 }) ? 'primary' : 'default'}
              disabled={mode === 'html' || !editor}
              onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}
              className="!px-1.5 !text-xs !font-semibold"
            >
              H2
            </Button>
          </Tooltip>
          <Tooltip title="Tiêu đề vừa (H3)">
            <Button
              size="small"
              type={editor?.isActive('heading', { level: 3 }) ? 'primary' : 'default'}
              disabled={mode === 'html' || !editor}
              onClick={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()}
              className="!px-1.5 !text-xs !font-semibold"
            >
              H3
            </Button>
          </Tooltip>

          <span className="mx-1 h-4 w-px bg-[#d7dfe7]" />

          <Tooltip title="Danh sách chấm">
            <Button
              size="small"
              type={editor?.isActive('bulletList') ? 'primary' : 'default'}
              disabled={mode === 'html' || !editor}
              onClick={() => editor?.chain().focus().toggleBulletList().run()}
              className="!px-1.5 !text-xs"
            >
              • List
            </Button>
          </Tooltip>
          <Tooltip title="Danh sách số">
            <Button
              size="small"
              type={editor?.isActive('orderedList') ? 'primary' : 'default'}
              disabled={mode === 'html' || !editor}
              onClick={() => editor?.chain().focus().toggleOrderedList().run()}
              className="!px-1.5 !text-xs"
            >
              1. List
            </Button>
          </Tooltip>

          <span className="mx-1 h-4 w-px bg-[#d7dfe7]" />

          <Tooltip title="Căn trái">
            <Button
              size="small"
              type={editor?.isActive({ textAlign: 'left' }) ? 'primary' : 'default'}
              disabled={mode === 'html' || !editor}
              onClick={() => editor?.chain().focus().setTextAlign('left').run()}
              className="!px-1.5 !text-xs"
            >
              Trái
            </Button>
          </Tooltip>
          <Tooltip title="Căn giữa">
            <Button
              size="small"
              type={editor?.isActive({ textAlign: 'center' }) ? 'primary' : 'default'}
              disabled={mode === 'html' || !editor}
              onClick={() => editor?.chain().focus().setTextAlign('center').run()}
              className="!px-1.5 !text-xs"
            >
              Giữa
            </Button>
          </Tooltip>
          <Tooltip title="Chèn liên kết">
            <Button
              size="small"
              type={editor?.isActive('link') ? 'primary' : 'default'}
              disabled={mode === 'html' || !editor}
              onClick={handleSetLink}
              className="!px-1.5 !text-xs"
            >
              Link
            </Button>
          </Tooltip>
        </div>

        <Segmented
          size="small"
          value={mode}
          onChange={(val) => handleModeChange(val as 'visual' | 'html')}
          options={[
            { label: 'Trực quan', value: 'visual' },
            { label: 'Mã HTML', value: 'html' },
          ]}
        />
      </div>

      {/* Editor Body */}
      {mode === 'visual' ? (
        <EditorContent editor={editor} />
      ) : (
        <Input.TextArea
          ref={(instance) => {
            htmlTextareaRef.current = instance?.resizableTextArea?.textArea ?? null;
          }}
          value={value}
          onChange={(e) => {
            lastEmittedRef.current = e.target.value;
            onChange(e.target.value);
          }}
          variant="borderless"
          className="!font-mono !text-xs !leading-relaxed"
          style={{ minHeight }}
          autoSize={{ minRows: Math.max(5, Math.round(minHeight / 22)), maxRows: 18 }}
          placeholder="<p>Nhập mã HTML...</p>"
        />
      )}
    </div>
  );
}
