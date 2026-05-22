import CodeMirror from '@uiw/react-codemirror';
import { javascript } from '@codemirror/lang-javascript';
import { python } from '@codemirror/lang-python';
import { html } from '@codemirror/lang-html';
import { css } from '@codemirror/lang-css';
import { dracula } from '@uiw/codemirror-theme-dracula';
import { EditorView } from '@codemirror/view';
import { useEffect, useRef, useState, useCallback } from 'react';
import { User } from '../types.ts';
import { AnimatePresence, motion } from 'motion/react';

interface EditorProps {
  value: string;
  onChange: (val: string) => void;
  onCursorActivity: (pos: { line: number; ch: number }) => void;
  onTyping: (isTyping: boolean) => void;
  lang: string;
  isDark: boolean;
  users?: Record<string, User>;
  me?: User;
}

export default function Editor({ value, onChange, onCursorActivity, onTyping, lang, isDark, users = {}, me }: EditorProps) {
  const typingTimer = useRef<NodeJS.Timeout | null>(null);
  const editorView = useRef<EditorView | null>(null);
  const [cursorCoords, setCursorCoords] = useState<Record<string, { x: number; y: number; lh: number }>>({});

  const updateRemoteCursors = useCallback(() => {
    if (!editorView.current) return;
    const view = editorView.current;
    const newCoords: Record<string, { x: number; y: number; lh: number }> = {};
    const wrapRect = view.dom.getBoundingClientRect();

    Object.entries(users).forEach(([uid, u]) => {
      if (!me || uid === me.uid || !u.cursorPos) return;
      try {
        const line = view.state.doc.line(u.cursorPos.line + 1);
        const pos = line.from + u.cursorPos.ch;
        const coords = view.coordsAtPos(pos);
        if (coords) {
          newCoords[uid] = {
            x: coords.left - wrapRect.left,
            y: coords.top - wrapRect.top,
            lh: coords.bottom - coords.top,
          };
        }
      } catch (e) {
        // Line might not exist yet
      }
    });
    setCursorCoords(newCoords);
  }, [users, me]);

  useEffect(() => {
    updateRemoteCursors();
  }, [users, updateRemoteCursors]);

  const getExtensions = () => {
    const exts = [
      EditorView.lineWrapping,
      EditorView.updateListener.of((update) => {
        if (update.selectionSet) {
          const pos = update.state.selection.main.head;
          const line = update.state.doc.lineAt(pos);
          onCursorActivity({
            line: line.number - 1,
            ch: pos - line.from,
          });
        }
        if (update.docChanged || update.selectionSet || update.viewportChanged) {
          updateRemoteCursors();
        }
      }),
    ];
    if (lang === 'javascript') exts.push(javascript());
    if (lang === 'python') exts.push(python());
    if (lang === 'htmlmixed' || lang === 'html') exts.push(html());
    if (lang === 'css') exts.push(css());
    return exts;
  };

  const handleChange = (val: string) => {
    onChange(val);
    onTyping(true);
    if (typingTimer.current) clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => onTyping(false), 2000);
  };

  return (
    <div className="flex-1 h-full overflow-hidden relative">
      <CodeMirror
        value={value}
        height="100%"
        theme={isDark ? dracula : 'light'}
        extensions={getExtensions()}
        onChange={handleChange}
        onCreateEditor={(view) => {
          editorView.current = view;
        }}
        basicSetup={{
          lineNumbers: true,
          foldGutter: true,
          dropCursor: true,
          allowMultipleSelections: false,
          indentOnInput: true,
        }}
        className="h-full text-[13.5px] leading-[1.68]"
      />

      {/* Remote Cursors Layer */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-30">
        {Object.entries(cursorCoords).map(([uid, coords]: [string, { x: number; y: number; lh: number }]) => {
          const u = users[uid];
          if (!u) return null;
          return (
            <div
              key={uid}
              className="absolute transition-all duration-75 linear"
              style={{ left: coords.x, top: coords.y }}
            >
              <div 
                className="absolute top-0 left-0 w-[2px] animate-pulse" 
                style={{ backgroundColor: u.color, height: coords.lh }} 
              />
              <AnimatePresence>
                {u.isTyping && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.8, y: 5 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.8, y: 5 }}
                    className="absolute top-[-20px] left-[1px] font-mono text-[10px] font-semibold px-[7px] py-[2px] rounded-[9px] whitespace-nowrap tracking-wider shadow-sm"
                    style={{ 
                      backgroundColor: u.color,
                      color: isLight(u.color) ? '#000' : '#fff'
                    }}
                  >
                    {u.nick}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function isLight(hex: string) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 150;
}

function initials(n: string) {
  return n.split(' ').filter(Boolean).map(w => w[0]).join('').toUpperCase().slice(0, 2);
}

