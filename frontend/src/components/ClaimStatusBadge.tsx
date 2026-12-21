import React from 'react';
import { ClaimStatus } from '../types';

const STATUS_STYLES: Record<ClaimStatus, string> = {
  SUBMITTED:
    'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60',
  UNDER_REVIEW:
    'bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 border border-blue-200 dark:border-blue-800/60',
  APPROVED:
    'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60',
  REJECTED:
    'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-800/60',
  ADDITIONAL_INFO_REQUIRED:
    'bg-purple-100 dark:bg-purple-950/60 text-purple-800 dark:text-purple-300 border border-purple-200 dark:border-purple-800/60',
  CANCELLED:
    'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-300 border border-slate-200 dark:border-slate-700',
  IN_PROGRESS:
    'bg-indigo-100 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/60',
  COMPLETED:
    'bg-teal-100 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-teal-800/60',
};

interface ClaimStatusBadgeProps {
  status: ClaimStatus;
  className?: string;
}

export const ClaimStatusBadge: React.FC<ClaimStatusBadgeProps> = ({ status, className = '' }) => (
  <span
    className={`inline-flex items-center justify-center text-center leading-tight text-xs px-2.5 py-0.5 rounded-full font-semibold break-words max-w-full ${STATUS_STYLES[status]} ${className}`}
  >
    {status.replace(/_/g, ' ')}
  </span>
);
