import { User } from '../types.ts';

interface SidebarProps {
  users: Record<string, User>;
  onLogout: () => void;
}

export default function Sidebar({ users, onLogout }: SidebarProps) {
  return (
    <div className="w-[196px] min-w-[196px] bg-[var(--bg2)] border-l border-[var(--b0)] flex flex-col overflow-hidden">
      <div className="p-[12px_14px_10px] font-mono text-[9px] font-semibold tracking-widest uppercase text-[var(--dim)] border-b border-[var(--b0)]">
        Participants
      </div>
      
      <div className="flex-1 overflow-y-auto py-[5px]">
        {Object.entries(users).map(([uid, u]) => (
          <div key={uid} className="px-[13px] py-2 flex items-center gap-[9px]">
            <div 
              className="w-2 h-2 rounded-full flex-shrink-0" 
              style={{ 
                backgroundColor: u.color,
                boxShadow: `0 0 6px ${u.color}66` 
              }} 
            />
            <div className="flex-1 min-w-0">
              <div className="text-xs font-semibold whitespace-nowrap overflow-hidden text-ellipsis">
                {u.name}
              </div>
              <div className="font-mono text-[9px] text-[var(--muted)]">
                @{u.nick}
              </div>
            </div>
            {u.isTyping && (
              <div className="font-mono text-[9px] px-[5px] py-[1px] rounded-[8px] bg-[var(--accent-bg)] text-[var(--accent)] whitespace-nowrap">
                typing
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="p-[10px_12px] border-top border-[var(--b0)]">
        <button 
          onClick={onLogout}
          className="w-full bg-transparent border border-[var(--b2)] rounded-[6px] text-[var(--muted)] font-sans text-[11px] py-[7px] hover:border-[var(--danger)] hover:text-[var(--danger)] transition-all"
        >
          Log out
        </button>
      </div>
    </div>
  );
}
