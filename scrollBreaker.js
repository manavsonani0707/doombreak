import {runGame} from './run.js';
import {duration,visibleMs} from './clock.js';
import { renderNoriSvg, pickLine } from './mascot.js';
import { getState, countTasks, recordScrollBreakerWin } from './state.js';
import { playTap, playWin } from './sound.js';
import { mountPatternPulse } from './patternPulse.js';
import { mountEchoGrid } from './echoGrid.js';
import { mountLogicFlip } from './logicFlip.js';
import { mountNumberFlow } from './numberFlow.js';

const TRIGGERS = [
  { id: 'bored', label: 'Just bored' },
  { id: 'tired', label: 'Brain feels tired' },
  { id: 'stressed', label: 'Stressed / avoiding work' },
  { id: 'autopilot', label: 'Thumb opened on autopilot' }
];

const EYE_CUES = [
  'Look at something 20 feet away and let your shoulders drop.',
  'Unclench your jaw, blink slowly twice, and take one deep belly breath.',
  'Sip some water or stretch your neck gently left and right.'
];

export function openScrollBreaker({ onFinished } = {}) {
  const modalRoot = document.getElementById('modal-root');
  modalRoot.classList.remove('hidden');

  let selectedTrigger = 'autopilot';
  let cleanupGame = null;
  let resetTimer = null, started=0;

  function closeModal() {
    if (cleanupGame) {
      cleanupGame();
      cleanupGame = null;
    }
    if (resetTimer) {
      clearInterval(resetTimer);
      resetTimer = null;
    }
    modalRoot.classList.add('hidden');
    modalRoot.innerHTML = '';
    if (onFinished) onFinished();
  }

  function renderIntro() {
    modalRoot.innerHTML = `
      <div class="modal-card">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <span class="game-chip chip-sage">Scroll-Breaker Mode</span>
          <button type="button" class="pill-btn" id="sb-close">Close</button>
        </div>

        <div style="display:flex; align-items:center; gap:14px; margin:10px 0 14px;">
          <div style="flex-shrink:0;">${renderNoriSvg('cheeky', 64)}</div>
          <div>
            <h2 style="margin:0 0 4px; font-family:var(--font-display); font-size:1.2rem;">Take a short break</h2>
            <p class="small muted" style="margin:0; line-height:1.45;">${pickLine('intercept')}</p>
          </div>
        </div>

        <div class="small" style="font-weight:700; margin-top:12px;">What tempted the scroll just now?</div>
        <div class="trigger-pills">
          ${TRIGGERS.map(
            (t) =>
              `<button type="button" class="trigger-pill ${t.id === selectedTrigger ? 'active' : ''}" data-trig="${t.id}">${t.label}</button>`
          ).join('')}
        </div>

        <div style="display:flex; justify-content:flex-end; gap:10px; margin-top:18px;">
          <button type="button" class="pill-btn primary" id="sb-start">Start Brain Spark</button>
        </div>
      </div>
    `;

    modalRoot.querySelector('#sb-close').addEventListener('click', closeModal);
    modalRoot.querySelectorAll('.trigger-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        playTap();
        selectedTrigger = btn.dataset.trig;
        renderIntro();
      });
    });
    modalRoot.querySelector('#sb-start').addEventListener('click', () => {
      playTap();
      renderGameStep();
    });
  }

  function renderGameStep() {
    started=visibleMs();
    modalRoot.innerHTML = `
      <div class="modal-card">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
          <span class="small muted" style="font-weight:700;">Step 1 of 2 • Brain Spark</span>
          <button type="button" class="pill-btn" id="sb-close">Close</button>
        </div>
        <div id="sb-game-slot"></div>
      </div>
    `;

    modalRoot.querySelector('#sb-close').addEventListener('click', closeModal);
    const slot = modalRoot.querySelector('#sb-game-slot');

    const games = [mountPatternPulse, mountEchoGrid, mountLogicFlip, mountNumberFlow];
    const chosen = games[Math.floor(Math.random() * games.length)];

    const maybeCleanup = runGame(slot,{mount:chosen}, {
      markBrainSpark: true,
      onComplete: () => {
        if (cleanupGame) {
          cleanupGame();
          cleanupGame = null;
        }
        renderMicroReset();
      }
    });

    if (typeof maybeCleanup === 'function') {
      cleanupGame = maybeCleanup;
    }
  }

  function renderMicroReset() {
    playTap('breathe');
    let secondsLeft = 15;
    const cue = EYE_CUES[Math.floor(Math.random() * EYE_CUES.length)];

    modalRoot.innerHTML = `
      <div class="modal-card" style="text-align:center;">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <span class="small muted" style="font-weight:700;">Step 2 of 2 • Eye &amp; Breath Reset</span>
          <button type="button" class="pill-btn" id="sb-close">Close</button>
        </div>

        <div class="breath-circle" id="sb-breath-text">Breathe</div>
        <p style="font-weight:700; font-size:1rem; margin:6px 0;">${cue}</p>
        <p class="small muted" id="sb-countdown">Refreshing your eyes... ${secondsLeft}s</p>

        <div style="margin-top:16px;">
          <button type="button" class="pill-btn" id="sb-finish-now">I feel refreshed</button>
        </div>
      </div>
    `;

    modalRoot.querySelector('#sb-close').addEventListener('click', closeModal);
    modalRoot.querySelector('#sb-finish-now').addEventListener('click', finishFlow);

    resetTimer = setInterval(() => {
      if(document.hidden||!document.hasFocus())return;
      secondsLeft -= 1;
      const cd = modalRoot.querySelector('#sb-countdown');
      if (cd) cd.textContent = `Refreshing your eyes... ${Math.max(0, secondsLeft)}s`;
      if (secondsLeft <= 0) {
        clearInterval(resetTimer);
        resetTimer = null;
        finishFlow();
      }
    }, 1000);
  }

  function finishFlow() {
    if (resetTimer) {
      clearInterval(resetTimer);
      resetTimer = null;
    }
    const day = getState().daily;
    playWin(!day.scrollBreaker && countTasks(day)===2?'complete':'reset');
    const elapsed=visibleMs()-started;
    recordScrollBreakerWin({trigger:selectedTrigger,seconds:elapsed/1000});

    modalRoot.innerHTML = `
      <div class="modal-card" style="text-align:center;">
        <div style="margin:6px auto 10px;">${renderNoriSvg('cheering', 76)}</div>
        <span class="game-chip chip-sage">Craving Replaced!</span>
        <h2 style="margin:6px 0; font-family:var(--font-display);">Reset complete</h2>
        <p class="small muted" style="line-height:1.5; max-width:380px; margin:8px auto 18px;">
          Reset time · ${duration(elapsed)}. Take a moment away from the screen.
        </p>
        <div style="display:flex; justify-content:center; gap:10px; flex-wrap:wrap;">
          <button type="button" class="pill-btn primary" id="sb-done">Back to Real Life</button>
          <button type="button" class="pill-btn" id="sb-bonus">Another reset</button>
        </div>
      </div>
    `;

    modalRoot.querySelector('#sb-done').addEventListener('click', closeModal);
    modalRoot.querySelector('#sb-bonus').addEventListener('click', () => {
      playTap();
      renderGameStep();
    });
  }

  renderIntro();
}
