import { expect, test } from 'vitest';
import { canManageRoom, roleName } from './room-roles.js';

test('room role labels are consistent', () => {
  expect(roleName('owner')).toBe('Owner');
  expect(roleName('moderator')).toBe('Moderator');
  expect(roleName('participant')).toBe('Participant');
});

test('only owners and moderators can manage a room', () => {
  expect(canManageRoom('owner')).toBe(true);
  expect(canManageRoom('moderator')).toBe(true);
  expect(canManageRoom('participant')).toBe(false);
});
