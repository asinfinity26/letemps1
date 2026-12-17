/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useNewsStore } from '../data/store';

export function ToastContainer() {
  const { toasts, dismissToast } = useNewsStore();

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:bottom-5 z-[95] flex flex-col gap-2 max-w-sm ml-auto pointer-events-none"
      aria-live="polite"
    >
      {toasts.map(toast => {
        const isSuccess = toast.type === 'success';
        const isError = toast.type === 'error';
        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-2.5 p-3.5 rounded-sm border shadow-xl text-xs font-medium transition-all ${
              isSuccess
                ? 'bg-[#faf9f6] dark:bg-[#121722] border-emerald-500/60 text-[#111315] dark:text-emerald-100'
                : isError
                ? 'bg-[#faf9f6] dark:bg-[#121722] border-red-500/60 text-[#111315] dark:text-red-100'
                : 'bg-[#faf9f6] dark:bg-[#121722] border-[#277898]/50 text-[#111315] dark:text-[#f4f2ed]'
            }`}
          >
            {isSuccess ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            ) : isError ? (
              <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
            ) : (
              <Info className="w-4 h-4 text-[#277898] dark:text-[#53b4d8] shrink-0 mt-0.5" />
            )}
            <span className="flex-1 leading-snug">{toast.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="p-0.5 opacity-60 hover:opacity-100 cursor-pointer"
              aria-label="Fermer la notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
