import {fresh} from './variety.js';
import { getEffectiveLevel, recordGameWin } from './state.js';
import { playGentleNudge, playTap, playWin } from './sound.js';
import { pickLine } from './mascot.js';

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildPairPuzzle(level) {
  const target = level === 1 ? 16 + Math.floor(Math.random() * 26) : 16 + level*6 + Math.floor(Math.random() * (14+level));
  const a1 = 3 + Math.floor(Math.random() * (target - 6));
  const b1 = target - a1;

  const pool = shuffle(Array.from({length:target-5},(_,i)=>i+3));
  const a2 = pool.find(n=>n!==a1 && n!==b1);
  const b2 = target-a2;
  const spare = pool.filter(n=>![a1,b1,a2,b2].includes(n));
  const distractors = [spare[0],spare.find(n=>n!==spare[0] && n+spare[0]!==target)];

  const bubbles = shuffle([a1, b1, a2, b2, ...distractors]);
  return { mode: 'pairs', target, bubbles };
}

function buildComparePuzzle(level) {
  const baseA = level === 1 ? 12 + Math.floor(Math.random() * 9) : 12 + 3*level + Math.floor(Math.random() * 18);
  const mulA = 3 + Math.floor(Math.random() * (4+level));
  const valA = baseA * mulA;

  const offset = (Math.random() > 0.5 ? 1 : -1) * (3 + Math.floor(Math.random() * 9));
  const valB = valA + offset;
  const mulB = 3 + Math.floor(Math.random() * (4+level));
  let baseB = Math.max(4, Math.round(valB / mulB));
  if(baseB*mulB===valA)baseB++;
  const actualB = baseB * mulB;

  const eqA = level>3 ? `${baseA-3} × ${mulA} + ${3*mulA}` : `${baseA} × ${mulA}`;
  const eqB = level>5 ? `${baseB+2} × ${mulB} − ${2*mulB}` : `${baseB} × ${mulB}`;



  return {
    mode: 'compare',
    eqA,
    eqB,
    valA,
    valB: actualB,
    winner: valA > actualB ? 'A' : 'B'
  };
}

export function mountNumberFlow(container, { fail, onComplete, markBrainSpark = true, win = recordGameWin, level = getEffectiveLevel() } = {}) {
  const useCompare = Math.random() > 0.5;

  if (useCompare) {
    const puz = fresh('number',()=>buildComparePuzzle(level));
    let solved = false;
    let attempts = 0;

    container.innerHTML = `
      <div class="arena-top">
        <div>
          <span class="game-chip chip-coral">Number Flow</span>
          <div class="small muted">Choose the expression with the larger answer.</div>
        </div>
        <button type="button" class="pill-btn" id="nf-hint-btn">Show hint</button>
      </div>
      <div class="feedback-note" id="nf-hint" hidden>Work out both expressions one step at a time. Multiply first. Compare the totals after multiplication.</div>

      <div class="choice-stack" style="margin-top:18px;">
        <button type="button" class="choice-btn" data-side="A" style="text-align:center; font-size:1.25rem; font-family:var(--font-display);">${puz.eqA}</button>
        <button type="button" class="choice-btn" data-side="B" style="text-align:center; font-size:1.25rem; font-family:var(--font-display);">${puz.eqB}</button>
      </div>
      <div id="nf-feedback"></div>
    `;

    container.querySelectorAll('.choice-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (solved) return;
        const side = btn.dataset.side;
        if (side === puz.winner) {
          solved = true;
          btn.classList.add('correct');
          playWin();
          win({
            axis: 'agility',
            solvedFirstTry: attempts === 0,
            markBrainSpark
          });
          const fb = container.querySelector('#nf-feedback');
          fb.innerHTML = `
            <div class="feedback-note">
              <strong>${pickLine('win')}</strong><br/>
              <span class="small muted">${puz.eqA} = ${puz.valA}, and ${puz.eqB} = ${puz.valB}.</span>
              <div style="margin-top:12px;">
                <button type="button" class="pill-btn primary" id="nf-next">Continue</button>
              </div>
            </div>
          `;
          fb.querySelector('#nf-next').addEventListener('click', () => {
            if (onComplete) onComplete({ axis: 'agility' });
          });
        } else {
          attempts += 1;
          btn.classList.add('gentle-wrong');
          if(fail)return fail();
          document.dispatchEvent(new CustomEvent('frosta-miss',{detail:'number'}));
          playGentleNudge();
          container.querySelector('#nf-feedback').innerHTML = `<div class="feedback-note">${pickLine('miss')}</div>`;
        }
      });
    });
    container.querySelector('#nf-hint-btn').onclick=()=>{container.querySelector('#nf-hint').hidden=false;playTap('hint')};
    return;
  }

  // Pair sum mode
  const puz = fresh('number',()=>buildPairPuzzle(level));
  let selectedIndices = [];
  let matchedIndices = new Set();
  let pairsFound = 0;
  let mistakes = 0;

  function render() {
    container.innerHTML = `
      <div class="arena-top">
        <div>
          <span class="game-chip chip-coral">Number Flow</span>
          <div class="small muted">Find <strong>2 pairs</strong> that add up to <strong>${puz.target}</strong></div>
        </div>
        <span class="pill-btn">${pairsFound} / 2 pairs</span>
      </div>
      <p class="small muted">Tap two numbers. Keep a pair if they add up to ${puz.target}; otherwise try another pair.</p>
      <button type="button" class="pill-btn" id="nf-hint-btn">Show hint</button>
      <div class="feedback-note" id="nf-hint" hidden>${selectedIndices.length?'Subtract your first pick from the target. Tap it again to undo.':'Subtract a bubble from '+puz.target+'. Look for the answer in another bubble.'}</div>

      <div class="bubble-grid">
        ${puz.bubbles
          .map((num, idx) => {
            const cls = matchedIndices.has(idx)
              ? 'matched'
              : selectedIndices.includes(idx)
              ? 'selected'
              : '';
            return `<button type="button" class="num-bubble ${cls}" data-idx="${idx}" ${
              matchedIndices.has(idx) ? 'disabled' : ''
            }>${num}</button>`;
          })
          .join('')}
      </div>
      <div id="nf-feedback"></div>
    `;

    container.querySelectorAll('.num-bubble').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (pairsFound >= 2) return;
        const idx = Number(btn.dataset.idx);
        if (matchedIndices.has(idx)) return;

        playTap();
        if (selectedIndices.includes(idx)) {
          selectedIndices = selectedIndices.filter((i) => i !== idx);
          render();
          return;
        }

        selectedIndices.push(idx);
        if (selectedIndices.length < 2) {
          render();
          return;
        }

        const [i1, i2] = selectedIndices;
        const sum = puz.bubbles[i1] + puz.bubbles[i2];
        if (sum === puz.target) {
          matchedIndices.add(i1);
          matchedIndices.add(i2);
          selectedIndices = [];
          pairsFound += 1;
          render();

          if (pairsFound >= 2) {
            playWin();
            win({
              axis: 'agility',
              solvedFirstTry: mistakes === 0,
              markBrainSpark
            });
            const fb = container.querySelector('#nf-feedback');
            fb.innerHTML = `
              <div class="feedback-note">
                <strong>${pickLine('win')}</strong><br/>
                <span class="small muted">Both ${puz.target}-sum pairs spotted smoothly.</span>
                <div style="margin-top:12px;">
                  <button type="button" class="pill-btn primary" id="nf-next">Continue</button>
                </div>
              </div>
            `;
            fb.querySelector('#nf-next').addEventListener('click', () => {
              if (onComplete) onComplete({ axis: 'agility' });
            });
          }
        } else {
          mistakes += 1;
          if(fail)return fail();
          document.dispatchEvent(new CustomEvent('frosta-miss',{detail:'number'}));
          playGentleNudge();
          selectedIndices = [];
          render();
          container.querySelector('#nf-feedback').innerHTML = `<div class="feedback-note">Those make ${sum} instead of ${puz.target}. Try another pair!</div>`;
        }
      });
    });
    container.querySelector('#nf-hint-btn').onclick=()=>{container.querySelector('#nf-hint').hidden=false;playTap('hint')};
  }

  render();
}
