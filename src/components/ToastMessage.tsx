import React, { useEffect } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';

interface ToastMessageProps {
  message: string;
  type: 'success' | 'error';
  onClose: () => void;
}

export const ToastMessage: React.FC<ToastMessageProps> = ({ message, type, onClose }) => {
  useEffect(() => {
    const timeout = window.setTimeout(onClose, 3600);
    return () => window.clearTimeout(timeout);
  }, [message, onClose]);

  const isSuccess = type === 'success';
  const Icon = isSuccess ? CheckCircle2 : AlertCircle;

  return (
    <div className="fixed left-4 right-4 top-20 z-[80] md:left-auto md:right-6 md:w-96 animate-fade-in">
      <div
        role="status"
        className={`rounded-2xl border px-4 py-3 shadow-2xl backdrop-blur-xl flex items-start gap-3 ${
          isSuccess
            ? 'bg-emerald-950/95 border-emerald-700/40 text-emerald-300'
            : 'bg-red-950/95 border-red-700/40 text-red-300'
        }`}
      >
        <Icon className="h-5 w-5 shrink-0 mt-0.5" />
        <p className="min-w-0 flex-1 text-xs font-bold leading-relaxed">{message}</p>
        <button
          type="button"
          onClick={onClose}
          className="shrink-0 rounded-lg p-1 text-current opacity-70 hover:opacity-100 hover:bg-white/10 transition-all"
          aria-label="Dismiss notification"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};
