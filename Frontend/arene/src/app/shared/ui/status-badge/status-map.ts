export type BadgeKind = 'challenge' | 'submission' | 'application' | 'verification' | 'verdict';

export type BadgeTone = 'muted' | 'link' | 'info' | 'warning' | 'success' | 'destructive';

export interface BadgeSpec {
  label: string;
  tone: BadgeTone;
  icon: string;
  pending?: boolean;
}

/**
 * The only status values defined by the Arène contracts. Unknown values are
 * intentionally absent so callers never see an invented state.
 */
export const STATUS_MAP: Record<BadgeKind, Readonly<Record<string, BadgeSpec>>> = {
  challenge: {
    DRAFT: { label: 'Draft', tone: 'muted', icon: 'lucidePencil' },
    PUBLISHED: { label: 'Open', tone: 'link', icon: 'lucideMegaphone' },
    IN_PROGRESS: { label: 'In progress', tone: 'info', icon: 'lucidePlay' },
    JUDGING: { label: 'Judging', tone: 'warning', icon: 'lucideScale' },
    CLOSED: { label: 'Closed', tone: 'success', icon: 'lucideFlag' },
    CANCELLED: { label: 'Cancelled', tone: 'destructive', icon: 'lucideBan' },
  },
  submission: {
    DRAFT: { label: 'Draft', tone: 'muted', icon: 'lucideFilePen' },
    SUBMITTED: { label: 'Submitted', tone: 'link', icon: 'lucideSend' },
    VERIFYING: { label: 'Verifying', tone: 'info', icon: 'lucideLoaderCircle', pending: true },
    PASSED: { label: 'Passed', tone: 'success', icon: 'lucideCircleCheck' },
    REJECTED: { label: 'Rejected', tone: 'destructive', icon: 'lucideCircleX' },
    WITHDRAWN: { label: 'Withdrawn', tone: 'muted', icon: 'lucideUndo2' },
  },
  application: {
    PENDING: { label: 'Pending', tone: 'warning', icon: 'lucideClock' },
    ACCEPTED: { label: 'Accepted', tone: 'success', icon: 'lucideCheck' },
    REJECTED: { label: 'Rejected', tone: 'destructive', icon: 'lucideX' },
    WITHDRAWN: { label: 'Withdrawn', tone: 'muted', icon: 'lucideUndo2' },
  },
  verification: {
    QUEUED: { label: 'Queued', tone: 'info', icon: 'lucideClock', pending: true },
    RUNNING: { label: 'Running', tone: 'info', icon: 'lucideLoaderCircle', pending: true },
    COMPLETED: { label: 'Completed', tone: 'success', icon: 'lucideCircleCheck' },
    ERROR: { label: 'Error', tone: 'destructive', icon: 'lucideTriangleAlert' },
  },
  verdict: {
    PASS: { label: 'Pass', tone: 'success', icon: 'lucideCheck' },
    FAIL: { label: 'Fail', tone: 'destructive', icon: 'lucideX' },
  },
};
