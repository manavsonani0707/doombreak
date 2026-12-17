import { GARDEN_ITEMS, getState, getUnlockedGardenItems } from './state.js';
import { playTap } from './sound.js';
import { callNoriAI, isAiConfigured } from './ai.js';

function renderGardenScene(unlockedIds) {
  const has = (id) => unlockedIds.has(id);

  return `
    <svg viewBox="0 0 560 220" width="100%" style="display:block; border-radius:14px;" aria-label="Your Doomsday Multiverse Citadel">
      <defs>
        <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#0A1120"/>
          <stop offset="100%" stop-color="#132234"/>
        </linearGradient>
        <radialGradient id="portalGrad" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#2EE59D" stop-opacity="0.8"/>
          <stop offset="70%" stop-color="#38BDF8" stop-opacity="0.35"/>
          <stop offset="100%" stop-color="#0B0E14" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="560" height="220" fill="url(#skyGrad)"/>

      <!-- Starfield -->
      <circle cx="52" cy="36" r="1.4" fill="#CBD5E1" opacity="0.7"/>
      <circle cx="145" cy="24" r="1.8" fill="#38BDF8" opacity="0.75"/>
      <circle cx="240" cy="40" r="1.2" fill="#FFFFFF" opacity="0.6"/>
      <circle cx="340" cy="28" r="1.6" fill="#2EE59D" opacity="0.7"/>
      <circle cx="420" cy="48" r="1.3" fill="#CBD5E1" opacity="0.6"/>

      <!-- Multiverse Crown (40 wins) -->
      ${
        has('sunbeam')
          ? `<circle cx="475" cy="48" r="32" fill="#2EE59D" opacity="0.22"/>
             <polygon points="455,58 461,38 470,49 475,32 480,49 489,38 495,58" fill="#FBBF24" stroke="#FDE68A" stroke-width="1.5"/>`
          : `<circle cx="475" cy="48" r="20" fill="#1E293B" opacity="0.7"/>`
      }

      <!-- Distant Citadel Horizon -->
      <path d="M0 165 Q160 142 320 160 T560 155 L560 220 L0 220 Z" fill="#142033"/>
      <path d="M0 182 Q210 164 410 184 T560 176 L560 220 L0 220 Z" fill="#192A3E"/>

      <!-- Emerald Shield (3 wins) -->
      ${
        has('moss')
          ? `<path d="M150 152 L180 152 L180 174 Q165 188 150 174 Z" fill="#115E46" stroke="#2EE59D" stroke-width="2.2"/>
             <circle cx="165" cy="166" r="5" fill="#2EE59D"/>`
          : ''
      }

      <!-- Obsidian Base Stones (always unlocked) -->
      <polygon points="95,190 118,172 142,190" fill="#334155" stroke="#475569" stroke-width="1.5"/>
      <polygon points="122,192 138,178 156,192" fill="#1E293B" stroke="#475569" stroke-width="1.5"/>

      <!-- Storm Spark (1 win) -->
      ${
        has('sprout')
          ? `<path d="M234 142 L222 162 L231 162 L224 182 L244 156 L234 156 Z" fill="#38BDF8" stroke="#BAE6FD" stroke-width="1"/>`
          : ''
      }

      <!-- Energy Core (6 wins) -->
      ${
        has('tea')
          ? `<circle cx="288" cy="172" r="14" fill="rgba(46,229,157,0.22)" stroke="#2EE59D" stroke-width="2"/>
             <circle cx="288" cy="172" r="6" fill="#5EF2B8"/>`
          : ''
      }

      <!-- Thunder Hammer (10 wins) -->
      ${
        has('bamboo')
          ? `<rect x="66" y="136" width="8" height="48" rx="3" fill="#94A3B8"/>
             <rect x="52" y="114" width="36" height="24" rx="5" fill="#CBD5E1" stroke="#38BDF8" stroke-width="2"/>`
          : ''
      }

      <!-- Cosmic Portal (15 wins) -->
      ${
        has('lotus')
          ? `<circle cx="362" cy="158" r="26" fill="url(#portalGrad)"/>
             <circle cx="362" cy="158" r="22" fill="none" stroke="#2EE59D" stroke-width="2.2" stroke-dasharray="6 4"/>`
          : ''
      }

      <!-- Doomsday Beacon (22 wins) -->
      ${
        has('lantern')
          ? `<line x1="422" y1="184" x2="422" y2="112" stroke="#64748B" stroke-width="3"/>
             <rect x="412" y="102" width="20" height="26" rx="7" fill="#134E3A" stroke="#2EE59D" stroke-width="2"/>
             <circle cx="422" cy="115" r="5" fill="#5EF2B8"/>`
          : ''
      }

      <!-- Star-Shield Crest (30 wins) -->
      ${
        has('bonsai')
          ? `<circle cx="502" cy="156" r="20" fill="#EF4444" stroke="#E2E8F0" stroke-width="2"/>
             <circle cx="502" cy="156" r="12" fill="#1D4ED8" stroke="#E2E8F0" stroke-width="1.5"/>
             <polygon points="502,148 504.2,153.2 509.8,153.6 505.5,157.2 506.8,162.8 502,159.8 497.2,162.8 498.5,157.2 494.2,153.6 499.8,153.2" fill="#FFFFFF"/>`
          : ''
      }
    </svg>
  `;
}

function renderRadarSvg(axes) {
  const keys = [
    { k: 'pattern', label: 'Pattern' },
    { k: 'memory', label: 'Memory' },
    { k: 'logic', label: 'Logic' },
    { k: 'agility', label: 'Agility' },
    { k: 'focus', label: 'Focus' }
  ];
  const cx = 130;
  const cy = 115;
  const maxR = 76;

  const pointAt = (idx, ratio) => {
    const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / keys.length;
    return [cx + Math.cos(angle) * maxR * ratio, cy + Math.sin(angle) * maxR * ratio];
  };

  const rings = [0.33, 0.66, 1].map((r) => {
    const pts = keys.map((_, i) => pointAt(i, r).join(',')).join(' ');
    return `<polygon points="${pts}" fill="none" stroke="#263147" stroke-width="1.2"/>`;
  });

  const spokes = keys.map((_, i) => {
    const [x, y] = pointAt(i, 1);
    return `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="#263147" stroke-width="1"/>`;
  });

  const dataPts = keys
    .map((item, i) => pointAt(i, Math.max(0.15, (axes[item.k] || 18) / 100)).join(','))
    .join(' ');

  const labels = keys.map((item, i) => {
    const [x, y] = pointAt(i, 1.24);
    return `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="middle" font-size="11" font-weight="700" fill="#CBD5E1">${item.label}</text>`;
  });

  return `
    <svg viewBox="0 0 260 230" width="240" style="display:block; margin:0 auto;" aria-label="5-Axis Mind Balance">
      ${rings.join('')}
      ${spokes.join('')}
      <polygon points="${dataPts}" fill="rgba(46, 229, 157, 0.25)" stroke="#2EE59D" stroke-width="2.4"/>
      ${labels.join('')}
    </svg>
  `;
}

function formatReclaimedEquivalent(mins) {
  if (mins === 0) return 'Use Scroll-Breaker once to start reclaiming hours from endless feeds.';
  if (mins < 30) return `That is enough quiet time to read ~${Math.round(mins * 0.7)} pages of a great book.`;
  if (mins < 90) return `Equivalent to a full unhurried walk + coffee without checking notifications.`;
  const hours = (mins / 60).toFixed(1);
  return `You rescued ${hours} hours from doomscrolling—enough for a movie or deep creative session!`;
}

export function renderMindGarden(root) {
  const state = getState();
  const { stats, activeDays } = state;
  const unlocked = getUnlockedGardenItems();
  const unlockedIds = new Set(unlocked.map((i) => i.id));
  let selectedNote = unlocked[unlocked.length - 1]?.note || GARDEN_ITEMS[0].note;

  const axisMeta = [
    { key: 'pattern', label: 'Pattern Recognition' },
    { key: 'memory', label: 'Working Memory' },
    { key: 'logic', label: 'Logical Reasoning' },
    { key: 'agility', label: 'Mental Agility' },
    { key: 'focus', label: 'Calm Focus' }
  ];

  const topTrigger = Object.entries(stats.triggers).sort((a, b) => b[1] - a[1])[0];

  function render() {
    root.innerHTML = `
      <section class="card">
        <div class="section-header">
          <div>
            <h1 class="section-title" style="font-size:1.25rem;">Multiverse Citadel</h1>
            <span class="small muted">${unlocked.length} of ${GARDEN_ITEMS.length} upgrades unlocked (${stats.totalWins} total wins)</span>
          </div>
        </div>

        <div class="garden-stage">
          ${renderGardenScene(unlockedIds)}
        </div>

        <div class="feedback-note" id="garden-note" style="margin-top:12px;">${selectedNote}</div>

        <div class="trigger-pills" style="margin-top:12px; margin-bottom:0;">
          ${GARDEN_ITEMS.map((item) => {
            const isOpen = unlockedIds.has(item.id);
            return `<button type="button" class="trigger-pill ${isOpen ? 'active' : ''}" data-gitem="${item.id}">
              ${isOpen ? item.name : `${item.name} (${item.unlocksAt} wins)`}
            </button>`;
          }).join('')}
        </div>
      </section>

      <section class="card-soft">
        <div class="section-header" style="margin-bottom:6px;">
          <h2 class="section-title">Time Rescued from Doomscrolling</h2>
          <span class="game-chip chip-sage" style="margin:0;">${stats.minutesReclaimed} mins</span>
        </div>
        <p class="small muted" style="margin:0; line-height:1.5;">${formatReclaimedEquivalent(stats.minutesReclaimed)}</p>
        <div class="small muted" style="margin-top:8px;">
          Scroll cravings beat: <strong>${stats.scrollCravingsBeat}</strong> • Active days: <strong>${activeDays.length}</strong>
          ${
            topTrigger && topTrigger[1] > 0
              ? ` • Most common scroll trigger: <strong>${topTrigger[0]}</strong>`
              : ''
          }
        </div>
      </section>

      <section class="card">
        <div class="section-header" style="margin-bottom:8px;">
          <div>
            <h2 class="section-title">Nori’s AI Habit Tip</h2>
            <span class="small muted">Personalized reflection via Google AI Studio</span>
          </div>
          <button type="button" class="pill-btn primary" id="ai-reflect-btn">Reflect with Nori</button>
        </div>
        <div id="ai-reflect-box" class="small muted" style="line-height:1.5;">
          ${
            isAiConfigured()
              ? 'Tap "Reflect with Nori" for a calm, funny tip based on your Mind Balance and scroll triggers.'
              : 'Connect your Google AI Studio key via "AI Setup" in the top bar to unlock personalized habit tips.'
          }
        </div>
      </section>

      <section class="card">
        <div class="section-header">
          <div>
            <h2 class="section-title">5-Axis Mind Balance</h2>
            <span class="small muted">Grows gently with every mini-game—no harsh IQ numbers</span>
          </div>
        </div>

        ${renderRadarSvg(stats.axes)}

        <div class="axis-row" style="margin-top:10px;">
          ${axisMeta
            .map(
              (ax) => `
            <div class="axis-bar-wrap">
              <div class="axis-label-row">
                <span>${ax.label}</span>
                <span class="muted">${stats.axes[ax.key]} / 100</span>
              </div>
              <div class="axis-track">
                <div class="axis-fill" style="width:${stats.axes[ax.key]}%;"></div>
              </div>
            </div>
          `
            )
            .join('')}
        </div>
      </section>
    `;

    root.querySelectorAll('[data-gitem]').forEach((btn) => {
      btn.addEventListener('click', () => {
        playTap();
        const item = GARDEN_ITEMS.find((g) => g.id === btn.dataset.gitem);
        if (!item) return;
        const isOpen = unlockedIds.has(item.id);
        selectedNote = isOpen
          ? `${item.name}: ${item.note}`
          : `${item.name} unlocks at ${item.unlocksAt} tiny wins (${Math.max(
              0,
              item.unlocksAt - stats.totalWins
            )} to go).`;
        root.querySelector('#garden-note').textContent = selectedNote;
      });
    });

    const reflectBtn = root.querySelector('#ai-reflect-btn');
    if (reflectBtn) {
      reflectBtn.addEventListener('click', async () => {
        playTap();
        const box = root.querySelector('#ai-reflect-box');
        if (!isAiConfigured()) {
          box.textContent = 'Tap "AI Setup" in the top bar first to connect Google AI Studio.';
          return;
        }
        reflectBtn.disabled = true;
        reflectBtn.textContent = 'Thinking...';
        box.textContent = 'Nori is looking at your Mind Garden...';
        try {
          const tip = await callNoriAI('insight', {
            minutesReclaimed: stats.minutesReclaimed,
            scrollCravingsBeat: stats.scrollCravingsBeat,
            axes: stats.axes,
            topTrigger: topTrigger ? topTrigger[0] : 'autopilot'
          });
          box.textContent = tip;
        } catch (err) {
          box.textContent = err.message;
        } finally {
          reflectBtn.disabled = false;
          reflectBtn.textContent = 'Reflect with Nori';
        }
      });
    }
  }

  render();
}
