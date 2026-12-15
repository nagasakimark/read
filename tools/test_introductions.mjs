import assert from 'node:assert/strict';
import { LessonScene } from '../src/game/lesson.js';

const calls = [];
const lesson = Object.create(LessonScene.prototype);
lesson.app = { audio: { unlock() {} } };
lesson.speak = key => new Promise(resolve => calls.push({key,resolve}));

const silent = lesson.introduction(null);
assert(silent.ready());
await silent.replay();
assert.equal(calls.length,0);

for (const key of ['gpc:s','w:the']) {
  const intro = lesson.introduction(key);
  const first = intro.replay();
  assert(!intro.ready());
  assert.equal(calls[0].key,key);
  calls.shift().resolve(false);
  await first;
  assert(lesson.introFailed && !intro.ready());

  const old = intro.replay(), latest = intro.replay();
  calls.shift().resolve(true);
  await old;
  assert(!intro.ready(), 'superseded playback must not unlock Next');
  calls.shift().resolve(true);
  await latest;
  assert(intro.ready() && !lesson.introFailed);
}
console.log('PASS silent letters, playback failure, retry and overlapping introductions');
