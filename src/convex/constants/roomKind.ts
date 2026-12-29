export const ROOM_KIND = {
  POLL: 'poll',
  PLANNING_POKER: 'planningPoker'
} as const;

export type RoomKind = (typeof ROOM_KIND)[keyof typeof ROOM_KIND];
