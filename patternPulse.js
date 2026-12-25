import {fresh} from './variety.js';
import { getEffectiveLevel, recordGameWin } from './state.js';
import { playGentleNudge, playTap, playWin } from './sound.js';
import { pickLine } from './mascot.js';

const SHAPES = ['circle', 'triangle', 'square', 'diamond'];
const FILLS = ['outline', 'soft', 'solid'];
const COLORS = ['#2EE59D', '#38BDF8', '#FB7185','#fbbf24','#ae80fa','#3690ff'];

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function renderTokenSvg({ shape, fill, color, count = 1, rotation = 0 }) {
  const fillAttr = fill === 'outline' ? 'none' : fill === 'soft' ? `${color}44` : color;
  const strokeAttr = color;

  const drawOne = (cx, cy, size) => {
    const r = size / 2;
    let body = '';
    if (shape === 'circle') {
      body = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fillAttr}" stroke="${strokeAttr}" stroke-width="2.4"/>`;
    } else if (shape === 'square') {
      body = `<rect x="${cx - r}" y="${cy - r}" width="${size}" height="${size}" rx="3" fill="${fillAttr}" stroke="${strokeAttr}" stroke-width="2.4"/>`;
    } else if (shape === 'diamond') {
      body = `<polygon points="${cx},${cy - r} ${cx + r},${cy} ${cx},${cy + r} ${cx - r},${cy}" fill="${fillAttr}" stroke="${strokeAttr}" stroke-width="2.4"/>`;
    } else {
      body = `<polygon points="${cx},${cy - r} ${cx + r},${cy + r} ${cx - r},${cy + r}" fill="${fillAttr}" stroke="${strokeAttr}" stroke-width="2.4" stroke-linejoin="round"/>`;
    }
    if (rotation) {
      return `<g transform="rotate(${rotation} ${cx} ${cy})">${body}</g>`;
    }
    return body;
  };

  let shapesMarkup = '';
  if (count === 1) {
    shapesMarkup = drawOne(28, 28, 26);
  } else if (count === 2) {
    shapesMarkup = drawOne(18, 28, 16) + drawOne(38, 28, 16);
  } else {
    shapesMarkup = drawOne(28, 16, 14) + drawOne(17, 37, 14) + drawOne(39, 37, 14);
  }

  return `<svg width="56" height="56" viewBox="0 0 56 56" aria-hidden="true">${shapesMarkup}</svg>`;
}

function tokenKey(t) {
  return `${t.shape}|${t.fill}|${t.color}|${t.count}|${t.rotation}`;
}

function generateMatrixPuzzle(level) {
  const rowShapes = shuffle(SHAPES).slice(0, 3);
  const colFills = shuffle(FILLS);
  const colColors = shuffle(COLORS);
  const rowCounts = shuffle([1, 2, 3]);
  const rotations = [0, 90, 180];

  const ruleVariant = level === 1 ? Math.floor(Math.random() * 2) : Math.floor(Math.random() * (level>=4?5:4));
  const cells = [];
  let hint = '';
  let explanation = '';

  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      if (ruleVariant === 0) {
        // Each row shares a shape; each column shifts fill + color
        cells.push({
          shape: rowShapes[r],
          fill: colFills[c],
          color: colColors[c],
          count: 1,
          rotation: 0
        });
        hint = 'Look across each row for the shape, and down each column for the fill style.';
        explanation = `Each row keeps the same shape (${rowShapes[2]}), while each column changes fill & color.`;
      } else if (ruleVariant === 1) {
        // Latin square of shapes + count progresses 1 -> 2 -> 3 across columns
        cells.push({
          shape: rowShapes[(r + c) % 3],
          fill: 'soft',
          color: colColors[r],
          count: c + 1,
          rotation: 0
        });
        hint = 'Notice how many items appear in each column, and which shape is missing from the bottom row.';
        explanation = 'Every row has all 3 shapes once, and each column steps from 1 to 2 to 3 items.';
      } else if (ruleVariant === 3 || ruleVariant === 4) {
        const offset=ruleVariant===3?c:2*c;
        cells.push({shape:rowShapes[(r+offset)%3],fill:colFills[r],color:colColors[c],
          count:ruleVariant===3?rowCounts[r]:1+(2*r+c)%3,rotation:0});
        hint='Each row uses each shape once. Match the colour above the gap and the shading to its left.';
        explanation='Look for the missing shape in the last row. The colour follows its column and the shading follows its row.';
      } else {
        // Triangle/shape rotates 0 -> 90 -> 180 across columns + fill cycles diagonally
        const rotShape = r===2?'triangle':rowShapes[r];
        cells.push({
          shape: rotShape,
          fill: colFills[(r + c) % 3],
          color: colColors[c],
          count: level >= 3 ? rowCounts[r] : 1,
          rotation: rotations[c]
        });
        hint = 'Watch how the shape rotates step-by-step from left to right and how the fill cycles.';
        explanation = 'Moving left to right rotates the shape by 90 degrees while cycling through all 3 fill styles.';
      }
    }
  }

  const answer = cells[8];
  const distractors = [];
  const used = new Set([tokenKey(answer)]);

  const candidateMods = [
    { ...answer, shape: rowShapes[(rowShapes.indexOf(answer.shape) + 1) % 3] },
    { ...answer, fill: FILLS[(FILLS.indexOf(answer.fill) + 1) % 3] },
    { ...answer, color: COLORS[(COLORS.indexOf(answer.color) + 1) % 3] },
    { ...answer, count: answer.count === 3 ? 1 : answer.count + 1 },
    { ...answer, rotation: (answer.rotation + 90) % 270 }
  ];

  for (const mod of candidateMods) {
    const k = tokenKey(mod);
    if (!used.has(k) && distractors.length < 3) {
      used.add(k);
      distractors.push(mod);
    }
  }

  while (distractors.length < 3) {
    const fallback = {
      shape: SHAPES[Math.floor(Math.random() * SHAPES.length)],
      fill: FILLS[Math.floor(Math.random() * FILLS.length)],
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      count: answer.count,
      rotation: 0
    };
    const k = tokenKey(fallback);
    if (!used.has(k)) {
      used.add(k);
      distractors.push(fallback);
    }
  }

  return {
    grid: cells.slice(0, 8),
    answer,
    options: shuffle([answer, ...distractors]),
    hint,
    explanation
  };
}

export function mountPatternPulse(container, { fail, onComplete, markBrainSpark = true, win = recordGameWin, level = getEffectiveLevel() } = {}) {
  const puzzle = fresh('pattern',()=>generateMatrixPuzzle(level),p=>JSON.stringify(p.grid));
  let solved = false;
  let attempts = 0;
  let showHint = false;

  function render() {
    container.innerHTML = `
      <div class="arena-top">
        <div>
          <span class="game-chip chip-sage">Pattern Pulse</span>
          <div class="small muted">Tap the tile that fits the question mark. Compare rows and columns.</div>
        </div>
        <button type="button" class="pill-btn soft-butter" id="pp-hint-btn">Gentle Hint</button>
      </div>

      <div class="matrix-grid">
        ${puzzle.grid.map((cell) => `<div class="matrix-cell">${renderTokenSvg(cell)}</div>`).join('')}
        <div class="matrix-cell mystery" aria-label="Missing tile">?</div>
      </div>

      <div class="options-row">
        ${puzzle.options
          .map(
            (opt, idx) =>
              `<button type="button" class="option-tile" data-idx="${idx}" aria-label="Option ${idx + 1}">
                ${renderTokenSvg(opt)}
              </button>`
          )
          .join('')}
      </div>

      ${showHint ? `<div class="feedback-note"><strong>Hint:</strong> ${puzzle.hint}</div>` : ''}
      <div id="pp-feedback"></div>
    `;

    container.querySelector('#pp-hint-btn').addEventListener('click', () => {
      playTap('hint');
      if(solved)return;
      attempts++;showHint = true;
      render();
    });

    container.querySelectorAll('.option-tile').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (solved) return;
        const idx = Number(btn.dataset.idx);
        const picked = puzzle.options[idx];
        const isCorrect = tokenKey(picked) === tokenKey(puzzle.answer);

        if (isCorrect) {
          solved = true;
          btn.classList.add('correct');
          playWin();
          win({
            axis: 'pattern',
            solvedFirstTry: attempts === 0,
            markBrainSpark
          });
          const fb = container.querySelector('#pp-feedback');
          fb.innerHTML = `
            <div class="feedback-note">
              <strong>${pickLine('win')}</strong><br/>
              <span class="small muted">${puzzle.explanation}</span>
              <div style="margin-top:12px; display:flex; gap:10px; flex-wrap:wrap;">
                <button type="button" class="pill-btn primary" id="pp-next">Continue</button>
              </div>
            </div>
          `;
          fb.querySelector('#pp-next').addEventListener('click', () => {
            if (onComplete) onComplete({ axis: 'pattern' });
          });
        } else {
          attempts += 1;
          btn.classList.add('gentle-wrong');
          if(fail)return fail();
          document.dispatchEvent(new CustomEvent('frosta-miss',{detail:'pattern'}));
          playGentleNudge();
          const fb = container.querySelector('#pp-feedback');
          fb.innerHTML = `<div class="feedback-note">${pickLine('miss')}</div>`;
        }
      });
    });
  }

  render();
}
