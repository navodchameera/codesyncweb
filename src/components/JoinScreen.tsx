import React, { useState } from 'react';
import { motion } from 'motion/react';

const PALETTE = [
  '#FF4D6D', '#FF9F1C', '#FFD60A', '#8AC926',
  '#1982C4', '#7B2FBE', '#F72585', '#4CC9F0',
  '#00B4D8', '#06D6A0', '#FB5607', '#3A86FF'
];

interface JoinScreenProps {
  onJoin: (data: { name: string; nick: string; color: string }) => void;
  roomId: string;
}

export default function JoinScreen({ onJoin, roomId }: JoinScreenProps) {
  const [name, setName] = useState('');
  const [nick, setNick] = useState('');
  const [color, setColor] = useState(PALETTE[0]);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setError('name');
    if (!nick.trim()) return setError('nick');
    onJoin({ name, nick, color });
  };

  return (
    <div className="fixed inset-0 z-[900] bg-[#07070a] flex items-center justify-center overflow-hidden">
      {/* Grid Background */}
      <div className="absolute inset-0 pointer-events-none opacity-[0.05]" 
           style={{ backgroundImage: 'linear-gradient(var(--accent) 1px, transparent 1px), linear-gradient(90deg, var(--accent) 1px, transparent 1px)', backgroundSize: '44px 44px' }} />
      
      {/* Radial Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] bg-[radial-gradient(circle,rgba(0,229,255,0.05)_0%,transparent_68%)] pointer-events-none" />

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative z-[1] w-[410px] max-w-[93vw] bg-white/[0.018] border border-white/[0.07] rounded-[14px] p-9 backdrop-blur-3xl"
      >
        <div className="font-mono text-[17px] font-medium text-white flex items-center gap-[9px] mb-1">
          <div className="w-[9px] h-[9px] rounded-full bg-[var(--accent)] shadow-[0_0_12px_var(--accent)] animate-pulse" />
          codesync
        </div>
        <div className="font-mono text-[11px] color-white/25 mb-[28px]">
          // real-time collaborative editor
        </div>

        <form onSubmit={handleSubmit} className="space-y-[15px]">
          <div>
            <label className="block text-[10px] font-semibold tracking-widest uppercase text-white/35 mb-[7px]">Full Name</label>
            <input
              className={`w-full bg-white/4 border rounded-[6px] px-[13px] py-[10px] text-white font-mono text-[13px] outline-none transition-all placeholder:text-white/18 ${error === 'name' ? 'border-red-500 animate-shake' : 'border-white/8 focus:border-[var(--accent)]/40 focus:bg-[var(--accent)]/4'}`}
              value={name}
              onChange={(e) => { setName(e.target.value); setError(null); }}
              placeholder="Kasun Perera"
              maxLength={40}
              autoComplete="off"
            />
          </div>

          <div>
            <label className="block text-[10px] font-semibold tracking-widest uppercase text-white/35 mb-[7px]">
              Nickname <span className="text-white/15 lowercase ml-1">// shown on cursor</span>
            </label>
            <input
              className={`w-full bg-white/4 border rounded-[6px] px-[13px] py-[10px] text-white font-mono text-[13px] outline-none transition-all placeholder:text-white/18 ${error === 'nick' ? 'border-red-500 animate-shake' : 'border-white/8 focus:border-[var(--accent)]/40 focus:bg-[var(--accent)]/4'}`}
              value={nick}
              onChange={(e) => { setNick(e.target.value); setError(null); }}
              placeholder="kasun"
              maxLength={16}
              autoComplete="off"
            />
          </div>

          <div>
            <label className="block text-[10px] font-semibold tracking-widest uppercase text-white/35 mb-[10px]">Cursor Color</label>
            <div className="flex flex-wrap gap-2 mb-6">
              {PALETTE.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`w-6 h-6 rounded-full border-2 transition-transform hover:scale-125 ${color === c ? 'border-white/85 scale-115 shadow-[0_0_0_3px_rgba(255,255,255,0.08)]' : 'border-transparent'}`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          <button
            type="submit"
            className="w-full bg-[var(--accent)] rounded-[6px] py-3 text-black font-bold text-sm tracking-wide hover:opacity-90 active:scale-[0.98] transition-all"
          >
            → &nbsp;Join Session
          </button>
        </form>

        <div className="text-center mt-[14px] font-mono text-[10px] text-white/20">
          session: <code className="text-white/38">{roomId}</code>
        </div>
        <div className="text-center mt-[7px] font-mono text-[9px] text-white/12">
          ⚡ open in multiple tabs to collaborate in real time
        </div>
      </motion.div>
    </div>
  );
}
