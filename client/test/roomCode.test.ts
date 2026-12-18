import { describe, expect, it } from 'vitest';
import { ROOM_CODE_HELP, roomCodeError, roomCodeInput } from '../src/roomCode';

describe('kodrutan', () => {
  it('gör om till versaler, tar bort mellanslag och kapar vid fyra tecken', () => {
    expect(roomCodeInput(' ab cd')).toBe('ABCD');
    expect(roomCodeInput('abcdef')).toBe('ABCD');
  });

  it('säger till om koden är för kort eller tom', () => {
    expect(roomCodeError('')).toBe(ROOM_CODE_HELP);
    expect(roomCodeError('ABC')).toBe(ROOM_CODE_HELP);
    expect(roomCodeError('ABCD')).toBe('');
  });
});
