export const ROOM_ROLE = {
  OWNER: 'owner',
  MODERATOR: 'moderator',
  PARTICIPANT: 'participant'
} as const;

export type RoomRole = (typeof ROOM_ROLE)[keyof typeof ROOM_ROLE];
