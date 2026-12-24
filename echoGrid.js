import {fresh} from './variety.js';
import { getEffectiveLevel, recordGameWin } from './state.js';
import { playGentleNudge, playTap, playTile, playWin } from './sound.js';
import { pickLine } from './mascot.js';

export function mountEchoGrid(container, { onComplete, markBrainSpark = true, win = recordGameWin, level = getEffectiveLevel() } = {}) {
  const gridSize = level === 1 ? 3 : level<7 ? 4 : 5;
  const totalCells = gridSize * gridSize;
  const seqLength = Math.min(10,4+Math.floor(level/2));
  const reverseMode = level >= 3 && (level%2===1||Math.random()<0.5);

  const sequence=fresh('echo',()=>{const sequence = [];
  while (sequence.length < seqLength) {
    const previous = sequence[sequence.length-1];
    let candidate = Math.floor(Math.random() * (sequence.length ? totalCells-1 : totalCells));
    if (candidate >= previous) candidate++;
    sequence.push(candidate);
  }

  return sequence});
  let phase = 'watching'; // 'watching' | 'recalling' | 'won'
  let userStep = 0;
  let attempts = 0;
  let timers = [];

  function clearTimers() {
    timers.forEach((t) => clearTimeout(t));
    timers = [];
  }

  function renderLayout(statusText) {
    container.innerHTML = `
      <div class="arena-top">
        <div>
          <span class="game-chip chip-sky">Echo Grid</span>
          <div class="small muted">${
            reverseMode
              ? 'Tap the glowing tiles in <strong>REVERSE</strong> order'
              : 'Watch the calm glow, then tap the tiles in the same order'
          }</div>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="pill-btn" id="eg-replay">Replay</button><button type="button" class="pill-btn" id="eg-hint-btn">Show hint</button></div>
      </div>

      <div id="eg-hint" class="feedback-note" hidden>${reverseMode?'Watch the full pattern, then tap the same tiles in reverse order.':'Watch each glowing tile, then tap the tiles in the same order.'} Use Replay if you want to see it again.</div>

      <div id="eg-status" class="small" style="text-align:center; font-weight:700; color:var(--sage-deep);">${statusText}</div>

      <div class="echo-grid" style="grid-template-columns: repeat(${gridSize}, 1fr);">
        ${Array.from({ length: totalCells }, (_, i) => `<button type="button" class="echo-tile" data-i="${i}" aria-label="Tile ${i + 1}"></button>`).join('')}
      </div>

      <div id="eg-feedback"></div>
    `;

    container.querySelector('#eg-replay').addEventListener('click', () => {
      if (phase === 'won') return;
      playSequence();
    });
    container.querySelector('#eg-hint-btn').addEventListener('click', () => {
      if(phase==='won')return;
      const hint=container.querySelector('#eg-hint');
      hint.hidden=false;
      attempts++;
      if(phase==='recalling'){
        const next=sequence[reverseMode?seqLength-userStep-1:userStep];
        container.querySelectorAll('.echo-tile')[next].classList.add('clue');
        hint.textContent='Tap the outlined tile next.';
      }else hint.textContent='Watch the lights first. Tap Show hint during your turn to see the next tile.';
      playTap('hint');
    });

    container.querySelectorAll('.echo-tile').forEach((tile) => {
      tile.addEventListener('click', () => handlePick(tile));
    });
  }

  function playSequence() {
    clearTimers();
    phase = 'watching';
    userStep = 0;
    const status = container.querySelector('#eg-status');
    if (status) status.textContent = 'Watch closely...';

    const tiles = container.querySelectorAll('.echo-tile');
    tiles.forEach((t) => t.classList.remove('lit', 'picked', 'miss','clue'));

    sequence.forEach((cellIndex, step) => {
      const t1 = setTimeout(() => {
        const target = container.querySelector(`.echo-tile[data-i="${cellIndex}"]`);
        if (target) {
          target.classList.add('lit');
          playTile(cellIndex);
        }
      }, 420 + step * 640);

      const t2 = setTimeout(() => {
        const target = container.querySelector(`.echo-tile[data-i="${cellIndex}"]`);
        if (target) target.classList.remove('lit');
      }, 420 + step * 640 + 420);

      timers.push(t1, t2);
    });

    const tEnd = setTimeout(() => {
      phase = 'recalling';
      const st = container.querySelector('#eg-status');
      if (st) {
        st.textContent = reverseMode
          ? `Your turn — tap ${seqLength} tiles in REVERSE order`
          : `Your turn — tap ${seqLength} tiles in order`;
      }
    }, 450 + sequence.length * 640);

    timers.push(tEnd);
  }

  function handlePick(tile) {
    if (phase !== 'recalling') return;
    container.querySelectorAll('.clue').forEach(t=>t.classList.remove('clue'));
    const idx = Number(tile.dataset.i);
    const expectedList = reverseMode ? [...sequence].reverse() : sequence;
    const expected = expectedList[userStep];

    if (idx === expected) {
      tile.classList.add('picked');
      playTile(idx);
      userStep += 1;

      if (userStep === expectedList.length) {
        phase = 'won';
        playWin();
        win({
          axis: 'memory',
          solvedFirstTry: attempts === 0,
          markBrainSpark
        });
        const status = container.querySelector('#eg-status');
        if (status) status.textContent = 'Memory locked in!';
        const fb = container.querySelector('#eg-feedback');
        fb.innerHTML = `
          <div class="feedback-note">
            <strong>${pickLine('win')}</strong><br/>
            <span class="small muted">You recalled all ${seqLength} tiles${reverseMode ? ' backward' : ''} cleanly.</span>
            <div style="margin-top:12px;">
              <button type="button" class="pill-btn primary" id="eg-next">Continue</button>
            </div>
          </div>
        `;
        fb.querySelector('#eg-next').addEventListener('click', () => {
          clearTimers();
          if (onComplete) onComplete({ axis: 'memory' });
        });
      }
    } else {
      attempts += 1;
      phase='watching';
      tile.classList.add('miss');
      document.dispatchEvent(new CustomEvent('frosta-miss',{detail:'echo'}));
          playGentleNudge();
      const fb = container.querySelector('#eg-feedback');
      fb.innerHTML = `<div class="feedback-note">${pickLine('miss')} Replaying the glow once more...</div>`;
      const t = setTimeout(() => {
        if (fb) fb.innerHTML = '';
        playSequence();
      }, 900);
      timers.push(t);
    }
  }

  renderLayout('Getting ready...');
  playSequence();

  return () => clearTimers();
}
