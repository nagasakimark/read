// Plays the app through its own buttons, for browser checks. window.bot({accuracy, stop}) starts it.
// Time runs faster, but every tap goes through the same hit test as a finger.
window.bot = ({ accuracy = 1, stop = () => false, realAudio = false, seed = 1, speed = 12 } = {}) => new Promise((resolve, reject) => {
  const { eng, audio } = app, seen = { acts: {}, scenes: {}, missing: [], steps: {} };
  let rnd = seed; const rand = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647;
  if (!realAudio) audio.play = async keys => { for (const k of [].concat(keys)) { audio.log.push(k); if (!audio.manifest[k]) seen.missing.push(k); } return 'played'; };
  const mid = u => [u.x + u.w / 2, u.y + u.h / 2];
  const tap = u => { eng._hit(...mid(u)); };
  const on = u => u && u.visible !== false && u.enabled !== false;
  let last = '', idle = 0, tried = null;
  const end = (f, v) => { clearInterval(timer); f(v); };
  const timer = setInterval(() => {
    try {
      eng.stepManual(1 / 30, speed);
      const s = eng.scene, name = s.constructor.name;
      if (stop(s, seen)) return end(resolve, seen);
      seen.scenes[name] = (seen.scenes[name] || 0) + 1;
      const mark = name + '|' + s.stepNo + '|' + s.results?.length + '|' + s.cur?.act + '|' + s.book?.page + '|' + s.bld?.trayItems.filter(t => t.placed >= 0).length + '|' + s.ui?.length + '|' + app.state.stats?.sessions;
      if (mark === last) { if (++idle > 900) return end(reject, new Error('Stuck at ' + mark + ' ' + JSON.stringify([s.ui?.map(u => u.label || u.icon), s.speaking, s.cur?.word, s.bld && { g: s.bld.guided, s: s.bld.slotItems.map(x => [x.label, x.filled, x.st]), t: s.bld.trayItems.map(x => [x.label, x.placed, x.st, Math.round(x.cx), Math.round(x.cy)]) }]))); } else { last = mark; idle = 0; }
      if (name === 'Outing') { if (!s.dead) s.exit(); return; }
      if (name === 'CelebrateScene' || name === 'GraduationScene') { if (s.t > 2) tap(s.ui.at(-1)); return; }
      if (name === 'HomeScene') { if (s.t > .3) tap(s.play_); return; }
      if (name !== 'LessonScene' || s.dead) return;
      const ui = s.ui || [];
      if (s.cur) {
        const act = s.cur.act; seen.acts[act] = 1;
        if (s.bld) {
          const gap = s.bld.slotItems.find(x => x.filled < 0); if (!gap || s.speaking) return;
          let tile = s.bld.trayItems.find(t => t.placed < 0 && t.label === gap.label);
          if (tried !== s.cur && !s.demo && rand() > accuracy) tile = s.bld.trayItems.find(t => t.placed < 0 && t.label !== gap.label) || tile;
          tried = s.cur;
          if (!tile) tile = s.bld.trayItems.find(t => t.placed >= 0 && s.bld.slotItems[t.placed].label !== t.label);   // take back a wrong one
          if (tile) eng._hit(tile.cx + tile.w / 2, tile.cy + s.bld.slotH / 2);
          return;
        }
        const cards = ui.filter(u => u.idx !== undefined && on(u) && u.st !== 'wrong' && u.st !== 'right');
        if (!cards.length || cards.length !== ui.filter(u => u.idx !== undefined && u.st !== 'wrong').length) return;
        let card = cards.find(u => u.idx === s.cur.answer);
        if (tried !== s.cur && !s.demo && rand() > accuracy) card = cards.find(u => u.idx !== s.cur.answer) || card;
        tried = s.cur; if (card) tap(card);
        return;
      }
      if (s.tracer && !s.tracer.complete) {      // write the letter through the same calls as a finger
        const tr = s.tracer; seen.steps.trace = 1; if (tr.rest > 0) return;
        const path = tr.f.stroke; s.pointerDown(...tr.px(path[0]), 1); for (const p of path) if (tr.finger !== null) s.pointerMove(...tr.px(p), 1); s.pointerUp(0, 0, 1);
        return;
      }
      if (s.book) {
        seen.steps.book = 1;
        if (s.book.practice === 'try') return void tap(ui.find(u => ['cat', '🐈'].includes(u.label)));
        const go = ui.find(u => ['fwd', 'check'].includes(u.icon)) || ui.find(u => u.label?.startsWith('ひらく'));
        if (on(go) && !s.speaking) tap(go);
        return;
      }
      const next = ui.find(u => /つぎの レッスン|ホームへ|おいわい|はじめる/.test(u.label || '')) || ui.find(u => u.icon === 'play');
      if (on(next) && !s.speaking) { if (/レッスン|ホーム|おいわい/.test(next.label || '')) { if (!s.finT || s.t - s.finT < 1) return; seen.ends = (seen.ends || 0) + 1; } tap(next); }
    } catch (e) { end(reject, e); }
  }, 16);
});
