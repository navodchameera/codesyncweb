import { motion, AnimatePresence } from 'motion/react';

interface ToastsProps {
  toasts: { id: string; msg: string; color: string }[];
}

export default function Toasts({ toasts }: ToastsProps) {
  return (
    <div className="fixed bottom-[18px] right-[18px] z-[9999] flex flex-col gap-[7px] pointer-events-none">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="bg-[var(--bg3)] border border-[var(--b2)] rounded-[6px] p-[9px_14px] font-mono text-[11px] flex items-center gap-2 shadow-[0_6px_28px_rgba(0,0,0,0.5)]"
          >
            <div 
              className="w-[7px] h-[7px] rounded-full flex-shrink-0" 
              style={{ 
                backgroundColor: t.color,
                boxShadow: `0 0 6px ${t.color}` 
              }} 
            />
            <span>{t.msg}</span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
