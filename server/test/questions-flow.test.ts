import { describe, it, expect, afterEach } from 'vitest';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { io as ioc, type Socket } from 'socket.io-client';
import { startServer, type RunningServer } from '../src/index';

const quiz = {
  id: 'q', title: 'Flerval',
  rounds: [{ id: 'r1', type: 'questions', title: 'Frågor', items: [
    { id: 'i1', spotifyUri: 'spotify:track:a', title: 'Låt', artist: 'X', year: 1990, questions: [
      { id: 'q1', text: 'Ett?', answer: 'A', wrongs: ['B', 'C', 'D'] },
      { id: 'q2', text: 'Två?', answer: 'E', wrongs: ['F', 'G', 'H'] },
    ] },
  ] }],
};

let srv: RunningServer | undefined; let sock: Socket | undefined;
afterEach(async () => { sock?.close(); await srv?.close(); srv = undefined; });
const call = (s: Socket, ev: string, p: unknown): Promise<any> => new Promise(r => s.emit(ev, p, r));

describe('one question at a time over the socket', () => {
  it('stamps nextQuestion with the server time so the next question gets a deadline', async () => {
    srv = await startServer({ port: 0, dataDir: mkdtempSync(join(tmpdir(), 'julquiz-')), backOnSilence: false });
    sock = ioc(`http://127.0.0.1:${srv.port}`, { transports: ['websocket'], forceNew: true });
    const { code } = await call(sock, 'host:create', { quiz, pin: '1234' });
    await call(sock, 'host:auth', { code, pin: '1234' });
    for (const type of ['startRound', 'play', 'openAnswers', 'showAnswer']) await call(sock, 'host:action', { code, action: { type } });
    const view = new Promise<any>(r => sock!.on('view', v => { if (v.questionNo === 2) r(v); }));
    expect((await call(sock, 'host:action', { code, action: { type: 'nextQuestion' } })).ok).toBe(true);
    const v = await view;
    expect(v.phase).toBe('answering');
    expect(v.answersClosesAt).toBeGreaterThan(Date.now());
  });
});
