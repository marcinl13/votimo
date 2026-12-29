export const POLL_STATUS = {
  OPEN: 'open',
  CLOSED: 'closed'
} as const;

export type PollStatus = (typeof POLL_STATUS)[keyof typeof POLL_STATUS];
