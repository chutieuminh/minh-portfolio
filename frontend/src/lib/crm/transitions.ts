import type { InquiryStatus } from '@/types/domain';

/**
 * CRM status transitions defined in BA Section 5.4 (UC03):
 * - new         -> consulting | cancelled
 * - consulting  -> quoted | cancelled
 * - quoted      -> in_progress | consulting | cancelled
 * - in_progress -> completed | cancelled
 * - completed   -> consulting (reopen requires reason)
 * - cancelled   -> new | consulting (reopen requires reason)
 */
export const ALLOWED_CRM_TRANSITIONS: Record<InquiryStatus, InquiryStatus[]> = {
  new: ['consulting', 'cancelled'],
  consulting: ['quoted', 'cancelled'],
  quoted: ['in_progress', 'consulting', 'cancelled'],
  in_progress: ['completed', 'cancelled'],
  completed: ['consulting'],
  cancelled: ['new', 'consulting'],
};

export function requiresTransitionReason(from: InquiryStatus, to: InquiryStatus): boolean {
  if (to === 'cancelled') return true;
  if (from === 'completed' || from === 'cancelled') return true;
  return false;
}

export function isTransitionAllowed(from: InquiryStatus, to: InquiryStatus): boolean {
  if (from === to) return false;
  return ALLOWED_CRM_TRANSITIONS[from].includes(to);
}

export const ALL_CRM_STATUSES: InquiryStatus[] = [
  'new',
  'consulting',
  'quoted',
  'in_progress',
  'completed',
  'cancelled',
];
