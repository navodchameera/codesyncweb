import React, { useState } from 'react';
import { Tool } from '../types.ts';
import { Type, Pencil, Eraser, Crosshair, Sun, Moon, Share2, LogOut, Check, Users, UsersRound } from 'lucide-react';

interface ToolbarProps {
  tool: Tool;
  setTool: (t: Tool) => void;
  lang: string;
  setLang: (l: string) => void;
  isDark: boolean;
  setIsDark: (d: boolean) => void;
  userCount: number;
  onLogout: () => void;
  addToast: (msg: string, color: string) => void;
  isSidebarOpen: boolean;
  setIsSidebarOpen: (o: boolean) => void;
}

export default function Toolbar({
  tool,
  setTool,
  lang,
  setLang,
  isDark,
  setIsDark,
  userCount,
  onLogout,
  addToast,
  isSidebarOpen,
  setIsSidebarOpen,
}: ToolbarProps) {
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      addToast('URL copied to clipboard!', 'var(--success)');
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy: ', err);
      addToast('Failed to copy URL', 'var(--danger)');
    }
  };

  return (
    <div className="h-[46px] min-h-[46px] bg-[var(--bg2)] border-b border-[var(--b0)] flex items-center px-[10px] gap-[3px] z-20">
      <div className="font-mono text-[13px] font-medium text-[var(--accent)] flex items-center gap-[6px] mr-1 select-none">
        <div className="w-[6px] h-[6px] rounded-full bg-[var(--accent)] shadow-[0_0_7px_var(--accent)]" />
        codesync
      </div>
      
      <div className="w-px h-5 bg-[var(--b2)] mx-[5px]" />

      <ToolButton
        active={tool === 'text'}
        onClick={() => setTool('text')}
        tip="Text (T)"
        icon={<Type size={16} />}
      />
      <ToolButton
        active={tool === 'draw'}
        onClick={() => setTool('draw')}
        tip="Draw (D)"
        icon={<Pencil size={16} />}
      />
      <ToolButton
        active={tool === 'erase'}
        onClick={() => setTool('erase')}
        tip="Eraser (E)"
        icon={<Eraser size={16} />}
      />
      <ToolButton
        active={tool === 'laser'}
        onClick={() => setTool('laser')}
        tip="Laser (L)"
        icon={<Crosshair size={16} />}
      />

      <ToolButton
        onClick={() => setIsSidebarOpen(!isSidebarOpen)}
        tip="Toggle participants"
        active={isSidebarOpen}
        icon={isSidebarOpen ? <Users size={16} /> : <UsersRound size={16} />}
      />

      <div className="w-px h-5 bg-[var(--b2)] mx-[5px]" />

      <select
        className="h-7 bg-[var(--bg3)] border border-[var(--b1)] rounded-[6px] text-[var(--text)] font-mono text-[11px] px-2 outline-none cursor-pointer focus:border-[var(--accent-b)]"
        value={lang}
        onChange={(e) => setLang(e.target.value)}
      >
        <option value="javascript">JavaScript</option>
        <option value="python">Python</option>
        <option value="htmlmixed">HTML</option>
        <option value="css">CSS</option>
        <option value="">Plain Text</option>
      </select>

      <ToolButton
        onClick={() => setIsDark(!isDark)}
        tip="Toggle theme"
        icon={isDark ? <Sun size={16} /> : <Moon size={16} />}
      />

      <div className="flex-1" />

      <div className="flex items-center gap-[6px] bg-[var(--bg3)] border border-[var(--b1)] rounded-full px-[10px] py-1 font-mono text-[10px] text-[var(--muted)]">
        <div className="w-[6px] h-[6px] rounded-full bg-[var(--success)] shadow-[0_0_5px_var(--success)]" />
        {userCount + 1} online
      </div>

      <div className="w-2" />

      <button
        onClick={handleShare}
        className={`h-7 rounded-[6px] px-3 font-bold text-[11px] tracking-wide transition-all flex items-center gap-[5px] ${copied ? 'bg-[var(--success)] text-white' : 'bg-[var(--accent)] text-black hover:opacity-85'}`}
      >
        {copied ? <Check size={12} strokeWidth={2.5} /> : <Share2 size={12} strokeWidth={2.5} />}
        {copied ? 'Copied!' : 'Share'}
      </button>

      <div className="w-[6px]" />

      <button
        onClick={onLogout}
        className="h-7 border border-[var(--b1)] rounded-[6px] px-[10px] text-[var(--muted)] font-sans text-[11px] hover:border-[var(--danger)] hover:text-[var(--danger)] transition-all"
      >
        Logout
      </button>
    </div>
  );
}

function ToolButton({ active, onClick, tip, icon }: { active?: boolean; onClick: () => void; tip: string; icon: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      title={tip}
      className={`w-8 h-8 rounded-[6px] flex items-center justify-center transition-all ${active ? 'bg-[var(--accent-bg)] text-[var(--accent)] ring-1 ring-inset ring-[var(--accent-b)]' : 'text-[var(--muted)] hover:bg-[var(--bg4)] hover:text-[var(--text)]'}`}
    >
      {icon}
    </button>
  );
}
