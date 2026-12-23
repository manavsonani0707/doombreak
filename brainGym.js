import {arcade} from './arcade.js';
import {mountExtra} from './extraGames.js';
import { getState, setDifficulty } from './state.js';
import { playTap } from './sound.js';
import { mountPatternPulse } from './patternPulse.js';
import { mountEchoGrid } from './echoGrid.js';
import { mountLogicFlip } from './logicFlip.js';
import { mountNumberFlow } from './numberFlow.js';

const GAMES = [...arcade,
 {id:'sequence',title:'Sequence Trail',chip:'Pattern recognition',chipClass:'chip-sage',desc:'Find the missing number in five sequences.',mount:(r,o)=>mountExtra(r,o,'sequence')},
 {id:'math',title:'Math Mosaic',chip:'Mental arithmetic',chipClass:'chip-sky',desc:'Solve five short arithmetic puzzles at your own pace.',mount:(r,o)=>mountExtra(r,o,'math')},
  {
    id: 'pattern',
    title: 'Pattern Pulse',
    chip: 'Fluid IQ • Spatial',
    chipClass: 'chip-sage',
    desc: 'Spot visual rules across clean 3×3 shape matrices.',
    mount: mountPatternPulse
  },
  {
    id: 'echo',
    title: 'Echo Grid',
    chip: 'Working Memory',
    chipClass: 'chip-sky',
    desc: 'Recall calm glowing tile sequences—forward or reverse.',
    mount: mountEchoGrid
  },
  {
    id: 'logic',
    title: 'Logic Flip',
    chip: 'Deductive Reasoning',
    chipClass: 'chip-butter',
    desc: 'Witty short riddles and lateral thinking twists.',
    mount: mountLogicFlip
  },
  {
    id: 'number',
    title: 'Number Flow',
    chip: 'Mental Agility',
    chipClass: 'chip-coral',
    desc: 'Calm pair-sums and quick intuition comparisons.',
    mount: mountNumberFlow
  }
];

export function renderBrainGym(root) {
  let activeGameId = null;
  let cleanupActive = null;

  function clearActive() {
    if (cleanupActive) {
      cleanupActive();
      cleanupActive = null;
    }
  }

  function render() {
    clearActive();
    const state = getState();

    if (activeGameId) {
      const game = GAMES.find((g) => g.id === activeGameId);
      root.innerHTML = `
        <div class="section-header">
          <button type="button" class="pill-btn" id="gym-back">&larr; All Brain Games</button>
          <span class="small muted">Flow Mode: <strong>${state.difficulty}</strong></span>
        </div>
        <div class="arena-box" id="gym-arena"></div>
      `;

      root.querySelector('#gym-back').addEventListener('click', () => {
        playTap();
        activeGameId = null;
        render();
      });

      const arena = root.querySelector('#gym-arena');
      const maybeCleanup = game.mount(arena, {
        markBrainSpark: true,
        onComplete: () => {
          // Relaunch a fresh puzzle of the same game or stay ready
          render();
        }
      });
      if (typeof maybeCleanup === 'function') cleanupActive = maybeCleanup;
      return;
    }

    root.innerHTML = `
      <div class="card-soft">
        <div class="section-header" style="margin-bottom:8px;">
          <div>
            <h1 class="section-title" style="font-size:1.25rem;">Calm Brain Gym</h1>
            <p class="small muted" style="margin:3px 0 0;">Zero red countdowns. Pick a 60-second spark whenever you feel curious.</p>
          </div>
        </div>

        <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px; margin-top:12px;">
          <span class="small" style="font-weight:700;">Challenge Flow:</span>
          <div class="segmented" role="group" aria-label="Challenge difficulty">
            ${['auto', 'chill', 'balanced', 'stretch']
              .map(
                (mode) =>
                  `<button type="button" class="${state.difficulty === mode ? 'active' : ''}" data-diff="${mode}">${
                    mode.charAt(0).toUpperCase() + mode.slice(1)
                  }</button>`
              )
              .join('')}
          </div>
        </div>
      </div>

      <div class="gym-grid">
        ${GAMES.map(
          (g) => `
          <button type="button" class="game-card" data-game="${g.id}">
            <div>
              <span class="game-chip ${g.chipClass}">${g.chip}</span>
              <h2 class="game-title">${g.title}</h2>
              <p class="game-desc">${g.desc}</p>
            </div>
            <div style="display:flex; justify-content:space-between; align-items:center; margin-top:4px;">
              <span class="small" style="font-weight:700; color:var(--sage-deep);">Play ~60s</span>
              <span aria-hidden="true" style="color:var(--sage-deep); font-weight:800;">&rarr;</span>
            </div>
          </button>
        `
        ).join('')}
      </div>
    `;

    root.querySelectorAll('[data-diff]').forEach((btn) => {
      btn.addEventListener('click', () => {
        playTap();
        setDifficulty(btn.dataset.diff);
        render();
      });
    });

    root.querySelectorAll('[data-game]').forEach((btn) => {
      btn.addEventListener('click', () => {
        playTap(btn.dataset.game);
        activeGameId = btn.dataset.game;
        render();
      });
    });
  }

  render();
  return () => clearActive();
}
