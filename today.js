import {
  clearStreakNotice,
  getState,
  getUnlockedGardenItems,
  HABIT_PRESETS,
  setCustomHabit,
  setHero,
  toggleMicroHabit
} from './state.js';
import { getActiveHero, getTimePeriod, pickLine, renderNoriSvg, SQUAD_HEROES } from './mascot.js';
import { playTap, playWin } from './sound.js';
import { callNoriAI, isAiConfigured } from './ai.js';
import { openScrollBreaker } from './scrollBreaker.js';

function openHabitModal(onSaved) {
  const modalRoot = document.getElementById('modal-root');
  const current = getState().habit;
  modalRoot.classList.remove('hidden');

  modalRoot.innerHTML = `
    <div class="modal-card">
      <div class="section-header">
        <h2 class="section-title">Choose Today's Tiny Habit</h2>
        <button type="button" class="pill-btn" id="hm-close">Close</button>
      </div>
      <p class="small muted" style="margin-top:0;">Pick something so small you can do it even on a tired day.</p>

      <div class="choice-stack">
        ${HABIT_PRESETS.map(
          (h) => `
          <button type="button" class="choice-btn ${current.id === h.id ? 'correct' : ''}" data-preset="${h.id}">
            <div>${h.title}</div>
            <div class="small muted" style="font-weight:500; margin-top:2px;">${h.sub}</div>
          </button>
        `
        ).join('')}
      </div>

      <form id="hm-custom-form" style="margin-top:16px; display:flex; gap:8px; flex-wrap:wrap;">
        <input
          type="text"
          id="hm-custom-input"
          placeholder="Or write your own tiny habit..."
          maxlength="64"
          style="flex:1; min-width:200px; padding:11px 14px; border-radius:999px; border:1px solid var(--border); background:var(--bg); font-family:inherit; font-size:0.9rem;"
        />
        <button type="submit" class="pill-btn primary">Use Custom</button>
      </form>
    </div>
  `;

  function close() {
    modalRoot.classList.add('hidden');
    modalRoot.innerHTML = '';
  }

  modalRoot.querySelector('#hm-close').addEventListener('click', close);
  modalRoot.querySelectorAll('[data-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      playTap();
      const chosen = HABIT_PRESETS.find((h) => h.id === btn.dataset.preset);
      if (chosen) {
        setCustomHabit(chosen);
        close();
        if (onSaved) onSaved();
      }
    });
  });

  modalRoot.querySelector('#hm-custom-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const val = modalRoot.querySelector('#hm-custom-input').value.trim();
    if (!val) return;
    playTap();
    setCustomHabit({
      id: 'custom',
      title: val,
      sub: 'Your personal zero-load daily sip'
    });
    close();
    if (onSaved) onSaved();
  });
}

export function renderToday(root, { navigate, showToast }) {
  const period = getTimePeriod();
  let currentLine = null;

  function render() {
    const state = getState();
    const { daily, stats, habit, kindStreak, restPasses, streakNotice } = state;
    const completedCount = [daily.scrollBreaker, daily.brainSpark, daily.microHabit].filter(Boolean).length;
    const allDone = completedCount === 3;
    const unlockedCount = getUnlockedGardenItems().length;

    if (!currentLine) {
      currentLine = allDone ? pickLine('allDone') : pickLine(period);
    }

    const noriMood = allDone ? 'cheering' : completedCount >= 1 ? 'happy' : 'zen';
    const activeHero = getActiveHero();

    root.innerHTML = `
      ${
        streakNotice
          ? `<div class="card-soft" style="display:flex; justify-content:space-between; align-items:center; gap:12px; background:var(--butter-soft); border-color:rgba(251,191,36,0.45);">
              <span class="small" style="font-weight:600;">${streakNotice}</span>
              <button type="button" class="pill-btn" id="dismiss-notice">Got it</button>
            </div>`
          : ''
      }

      <section class="mascot-card">
        <button type="button" class="mascot-avatar" id="nori-tap" title="Tap for a fresh Doomsday Squad quote">
          ${renderNoriSvg(noriMood, 62)}
        </button>
        <div style="flex:1;">
          <div class="mascot-greeting">${activeHero.name} • ${activeHero.role}</div>
          <p class="mascot-line" id="nori-quote">${currentLine}</p>
          <div class="squad-strip" role="group" aria-label="Choose Doomsday Squad buddy">
            ${SQUAD_HEROES.map(
              (h) =>
                `<button type="button" class="squad-chip ${h.id === activeHero.id ? 'active' : ''}" data-hero="${h.id}">${h.name}</button>`
            ).join('')}
          </div>
          <div class="mascot-hint">Tap your hero anytime for a zero-stress brain boost</div>
        </div>
      </section>

      <button type="button" class="sos-cta" id="btn-scroll-breaker">
        <div>
          <span class="sos-title">Break the Doomscroll</span>
          <span class="sos-sub">90-second stress relief &amp; IQ spark instead of a 7-hour feed trap</span>
        </div>
        <span class="sos-badge">Launch Reset &rarr;</span>
      </button>

      <section class="card">
        <div class="section-header">
          <div>
            <h1 class="section-title">Today’s 3 Tiny Targets</h1>
            <span class="small muted">${
              allDone
                ? 'All 3 done! Zero pressure for anything else today.'
                : completedCount >= 1
                ? `${completedCount}/3 done — Minimum Viable Day achieved!`
                : 'Just 1 tiny win keeps your rhythm alive.'
            }</span>
          </div>
          <span class="game-chip chip-sage" style="margin:0;">${completedCount} / 3</span>
        </div>

        <div class="targets-list">
          <div class="target-item ${daily.scrollBreaker ? 'done' : ''}">
            <div class="target-left">
              <span class="target-check" aria-hidden="true">${daily.scrollBreaker ? '✓' : ''}</span>
              <div>
                <span class="target-title">Beat 1 scroll craving</span>
                <span class="target-sub">Use Scroll-Breaker once when boredom hits</span>
              </div>
            </div>
            ${
              daily.scrollBreaker
                ? '<span class="small" style="font-weight:700; color:var(--sage-deep);">+15m saved</span>'
                : '<button type="button" class="pill-btn primary" id="target-sb-btn">Refresh</button>'
            }
          </div>

          <div class="target-item ${daily.brainSpark ? 'done' : ''}">
            <div class="target-left">
              <span class="target-check" aria-hidden="true">${daily.brainSpark ? '✓' : ''}</span>
              <div>
                <span class="target-title">Play 1 Brain Spark</span>
                <span class="target-sub">60s of pattern, memory, logic, or number flow</span>
              </div>
            </div>
            ${
              daily.brainSpark
                ? '<span class="small" style="font-weight:700; color:var(--sage-deep);">Sparked!</span>'
                : '<button type="button" class="pill-btn" id="target-gym-btn">Play</button>'
            }
          </div>

          <div class="target-item ${daily.microHabit ? 'done' : ''}">
            <div class="target-left">
              <button
                type="button"
                class="target-check"
                id="habit-check-btn"
                aria-label="Toggle micro-habit completion"
              >${daily.microHabit ? '✓' : ''}</button>
              <div>
                <span class="target-title">${habit.title}</span>
                <span class="target-sub">${habit.sub}</span>
              </div>
            </div>
            <button type="button" class="pill-btn" id="swap-habit-btn">Swap</button>
          </div>
        </div>
      </section>

      <section class="stats-strip" aria-label="Quick progress">
        <div class="stat-box">
          <span class="stat-val">${kindStreak}d</span>
          <span class="stat-lbl">Kind Streak (${restPasses} pass${restPasses === 1 ? '' : 'es'})</span>
        </div>
        <div class="stat-box">
          <span class="stat-val">${stats.minutesReclaimed}m</span>
          <span class="stat-lbl">Scroll Time Saved</span>
        </div>
        <div class="stat-box">
          <span class="stat-val">${unlockedCount}/9</span>
          <span class="stat-lbl">Citadel Upgrades</span>
        </div>
      </section>
    `;

    const dismiss = root.querySelector('#dismiss-notice');
    if (dismiss) {
      dismiss.addEventListener('click', () => {
        clearStreakNotice();
        render();
      });
    }

    root.querySelectorAll('[data-hero]').forEach((btn) => {
      btn.addEventListener('click', () => {
        playTap();
        setHero(btn.dataset.hero);
        currentLine = pickLine(period);
        render();
      });
    });

    root.querySelector('#nori-tap').addEventListener('click', async () => {
      playTap();
      const quoteEl = root.querySelector('#nori-quote');
      if (isAiConfigured()) {
        quoteEl.textContent = 'Nori is brewing a fresh thought...';
        try {
          currentLine = await callNoriAI('cheer', { period, context: 'home-tap' });
        } catch {
          currentLine = pickLine('jokes');
        }
      } else {
        currentLine = pickLine('jokes');
      }
      if (quoteEl) quoteEl.textContent = currentLine;
    });

    const launchSB = () => {
      playTap();
      openScrollBreaker({
        onFinished: () => {
          currentLine = pickLine('win');
          render();
        }
      });
    };

    root.querySelector('#btn-scroll-breaker').addEventListener('click', launchSB);
    const targetSb = root.querySelector('#target-sb-btn');
    if (targetSb) targetSb.addEventListener('click', launchSB);

    const targetGym = root.querySelector('#target-gym-btn');
    if (targetGym) {
      targetGym.addEventListener('click', () => {
        playTap();
        navigate('gym');
      });
    }

    root.querySelector('#habit-check-btn').addEventListener('click', () => {
      const done = toggleMicroHabit();
      if (done) {
        playWin();
        showToast('Tiny habit done — your Mind Garden grew!');
      } else {
        playTap();
      }
      render();
    });

    root.querySelector('#swap-habit-btn').addEventListener('click', () => {
      playTap();
      openHabitModal(() => {
        showToast('Tiny habit updated!');
        render();
      });
    });
  }

  render();
}
