import { getState, toggleSound } from './state.js';
import { playTap, playWin } from './sound.js';
import {
  getSavedApiKey,
  isAiConfigured,
  probeServerProxy,
  saveApiKey,
  testGeminiConnection
} from './ai.js';
import { renderToday } from './today.js';
import { renderBrainGym } from './brainGym.js';
import { renderMindGarden } from './mindGarden.js';

const mainEl = document.getElementById('app-main');
const soundBtn = document.getElementById('sound-toggle');
const soundIcon = document.getElementById('sound-icon');
const aiSetupBtn = document.getElementById('ai-setup-btn');
const aiBadgeText = document.getElementById('ai-badge-text');
const navBtns = document.querySelectorAll('.nav-btn');
const brandHome = document.getElementById('brand-home');
const toastRoot = document.getElementById('toast-root');
const modalRoot = document.getElementById('modal-root');

let currentRoute = 'today';
let cleanupView = null;

function showToast(msg) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  toastRoot.appendChild(el);
  setTimeout(() => el.remove(), 2800);
}

function syncSoundLabel() {
  const on = getState().soundEnabled;
  soundIcon.textContent = on ? 'Sound On' : 'Muted';
}

function syncAiBadge() {
  const active = isAiConfigured();
  aiBadgeText.textContent = active ? 'AI: Ready' : 'AI Setup';
  aiSetupBtn.style.borderColor = active ? 'var(--sage)' : 'var(--border)';
  aiSetupBtn.style.color = active ? 'var(--sage-deep)' : 'var(--muted)';
  aiSetupBtn.style.background = active ? 'var(--sage-soft)' : 'var(--surface)';
}

function openAiSetupModal() {
  const savedKey = getSavedApiKey();
  modalRoot.classList.remove('hidden');

  modalRoot.innerHTML = `
    <div class="modal-card">
      <div class="section-header">
        <div>
          <span class="game-chip chip-sage" style="margin-bottom:4px;">Google AI Studio</span>
          <h2 class="section-title">Connect Nori to Gemini AI</h2>
        </div>
        <button type="button" class="pill-btn" id="ai-close">Close</button>
      </div>

      <p class="small muted" style="line-height:1.5; margin-top:4px;">
        Power Nori with fresh jokes, personalized habit tips, and AI-generated Logic Flip riddles.
      </p>

      <div class="card-soft" style="padding:14px; margin:12px 0;">
        <div class="small" style="font-weight:700; margin-bottom:6px;">How to get your free Google AI Studio key:</div>
        <ol class="small muted" style="margin:0; padding-left:18px; line-height:1.6;">
          <li>Open <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener" style="color:var(--sage-deep); font-weight:700;">aistudio.google.com/apikey</a></li>
          <li>Sign in with Google &amp; click <strong>Create API key</strong></li>
          <li>Paste it below (stored only in your browser) <em>or</em> put it in <code>.env</code> / Vercel <code>GEMINI_API_KEY</code></li>
        </ol>
      </div>

      <form id="ai-key-form" style="display:flex; flex-direction:column; gap:10px;">
        <label class="small" for="ai-key-input" style="font-weight:700;">Your Google AI Studio API Key</label>
        <input
          type="password"
          id="ai-key-input"
          placeholder="AIzaSy..."
          autocomplete="off"
          style="width:100%; padding:11px 14px; border-radius:12px; border:1px solid var(--border); background:var(--bg); font-family:inherit; font-size:0.92rem;"
        />
        <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:4px;">
          <button type="submit" class="pill-btn primary" id="ai-save-test">Save &amp; Test Connection</button>
          ${savedKey ? '<button type="button" class="pill-btn" id="ai-clear">Clear Key</button>' : ''}
        </div>
      </form>

      <div id="ai-test-status" style="margin-top:12px;"></div>
    </div>
  `;

  modalRoot.querySelector('#ai-key-input').value = savedKey;
  const close = () => {
    modalRoot.classList.add('hidden');
    modalRoot.innerHTML = '';
  };

  modalRoot.querySelector('#ai-close').addEventListener('click', close);

  const clearBtn = modalRoot.querySelector('#ai-clear');
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      playTap();
      saveApiKey('');
      syncAiBadge();
      showToast('Browser API key removed');
      close();
      navigate(currentRoute);
    });
  }

  modalRoot.querySelector('#ai-key-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = modalRoot.querySelector('#ai-key-input').value.trim();
    const statusEl = modalRoot.querySelector('#ai-test-status');
    const saveBtn = modalRoot.querySelector('#ai-save-test');

    if (!input) {
      statusEl.innerHTML = '<div class="feedback-note">Paste an API key first, or use <code>.env</code> on your PC.</div>';
      return;
    }

    saveBtn.disabled = true;
    saveBtn.textContent = 'Testing...';
    statusEl.innerHTML = '<div class="feedback-note">Checking available Gemini models and testing Nori...</div>';

    try {
      const { reply, model } = await testGeminiConnection(input);
      saveApiKey(input);
      syncAiBadge();
      playWin();
      statusEl.innerHTML = `<div class="feedback-note" style="background:var(--sage-soft); border-color:var(--sage);"></div>`;
      statusEl.firstElementChild.textContent = `Connected! ${model} · Nori says: "${reply}"`;
      navigate(currentRoute);
    } catch (err) {
      statusEl.innerHTML = `<div class="feedback-note" style="background:var(--coral-soft); border-color:var(--coral);"></div>`;
      statusEl.firstElementChild.textContent = `Could not connect: ${err.message}`;
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = 'Save & Test Connection';
    }
  });
}

function navigate(route) {
  if (cleanupView) {
    cleanupView();
    cleanupView = null;
  }

  currentRoute = route;
  navBtns.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.route === route);
  });

  mainEl.innerHTML = '';
  if (route === 'today') {
    const maybe = renderToday(mainEl, { navigate, showToast });
    if (typeof maybe === 'function') cleanupView = maybe;
  } else if (route === 'gym') {
    const maybe = renderBrainGym(mainEl, { navigate, showToast });
    if (typeof maybe === 'function') cleanupView = maybe;
  } else {
    const maybe = renderMindGarden(mainEl, { navigate, showToast });
    if (typeof maybe === 'function') cleanupView = maybe;
  }
}

navBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    playTap();
    navigate(btn.dataset.route);
  });
});

brandHome.addEventListener('click', () => {
  playTap();
  navigate('today');
});

brandHome.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    navigate('today');
  }
});

soundBtn.addEventListener('click', () => {
  const on = toggleSound();
  syncSoundLabel();
  if (on) playTap();
  showToast(on ? 'Calm chimes enabled' : 'Sounds muted');
});

aiSetupBtn.addEventListener('click', () => {
  playTap();
  openAiSetupModal();
});

syncSoundLabel();
syncAiBadge();
navigate(currentRoute);

probeServerProxy().then((ready) => {
  if (ready) {
    syncAiBadge();
  }
});
