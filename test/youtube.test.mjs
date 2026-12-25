import test from 'node:test';
import assert from 'node:assert/strict';
import { parseLink } from '../youtube.mjs';

test('odkazy na YouTube', () => {
  const v = { video: 'f5hEBU725ec' };
  for (const u of ['https://www.youtube.com/watch?v=f5hEBU725ec&list=PLabcdefghijk&index=2', 'https://youtu.be/f5hEBU725ec?si=x', 'https://m.youtube.com/shorts/f5hEBU725ec', 'https://music.youtube.com/watch?v=f5hEBU725ec']) assert.deepEqual(parseLink(u), v, u);
  assert.deepEqual(parseLink('https://www.youtube.com/playlist?list=PL755A8BBF30CBACE8'), { list: 'PL755A8BBF30CBACE8' });
  assert.throws(() => parseLink('https://youtube.com.evil.cz/watch?v=f5hEBU725ec'), /nevede na YouTube/);
  assert.throws(() => parseLink('https://www.youtube.com/@kanal'), /video ani na playlist/);
  assert.throws(() => parseLink('Kabát'), /není odkaz/);
});
