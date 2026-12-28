import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, Info, ShieldCheck } from 'lucide-react';

export interface ToastMessage {
  id: string;
  text: string;
  tone?: 'success' | 'info' | 'safety';
}

export const ToastStack: React.FC<{ toasts: ToastMessage[] }> = ({ toasts }) => (
  <div className="pointer-events-none fixed bottom-5 right-5 z-[60] flex max-w-sm flex-col gap-2">
    <AnimatePresence>
      {toasts.map((t) => (
        <motion.div
          key={t.id}
          initial={{ opacity: 0, y: 18, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 10, scale: 0.94 }}
          className="glass-pill flex items-center gap-2.5 rounded-2xl border-emerald-500/25 px-4 py-3 text-xs font-medium shadow-2xl"
        >
          {t.tone === 'safety' ? (
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
          ) : t.tone === 'info' ? (
            <Info className="h-4 w-4 shrink-0 text-violet-400" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          )}
          <span>{t.text}</span>
        </motion.div>
      ))}
    </AnimatePresence>
  </div>
);
