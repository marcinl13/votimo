export type RoomRole = 'owner' | 'moderator' | 'participant';

export function roleName(role: RoomRole) {
  return role === 'owner' ? 'Owner' : role === 'moderator' ? 'Moderator' : 'Participant';
}

export function canManageRoom(role: RoomRole) {
  return role === 'owner' || role === 'moderator';
}
