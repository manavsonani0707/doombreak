import {fresh} from './variety.js';
import { getEffectiveLevel, getState, markLogicSeen, recordGameWin } from './state.js';
import { playGentleNudge, playTap, playWin } from './sound.js';

import { pickLine } from './mascot.js';

const LOGIC_DECK = [
  {
    id: 'l1',
    prompt: 'A phone battery drops 50% in 2 hours of reels. At this rate, if your friend starts at 80% and only reads a paperback book, how much battery do they lose in 2 hours?',
    options: ['40%', '0% (it is a paperback book!)', '20%', '80%'],
    answer: 1,
    hint: 'Check what kind of object your friend is actually holding.',
    explanation: 'A paperback book has no battery—just pure brain peace.'
  },
  {
    id: 'l2',
    prompt: 'Three friends—Maya, Leo, and Sam—sit in a row. Maya is not at either end. Leo is to the right of Maya. Who sits on the far left?',
    options: ['Maya', 'Leo', 'Sam', 'Impossible to tell'],
    answer: 2,
    hint: 'Place Maya in the middle first, then see which side is left for Sam.',
    explanation: 'Maya is in the middle, Leo is on the right, so Sam must be on the far left.'
  },
  {
    id: 'l3',
    prompt: 'Which word does NOT belong with the others?',
    options: ['Whisper', 'Scroll', 'Tap', 'Swipe'],
    answer: 0,
    hint: 'Think about phone gestures vs. human voice.',
    explanation: 'Scroll, Tap, and Swipe are touchscreen gestures; Whisper is not.'
  },
  {
    id: 'l4',
    prompt: 'If 5 machines take 5 minutes to make 5 widgets, how long would 100 machines take to make 100 widgets?',
    options: ['100 minutes', '20 minutes', '5 minutes', '1 minute'],
    answer: 2,
    hint: 'Find out how long ONE machine takes to make ONE widget.',
    explanation: 'Each machine makes 1 widget in 5 minutes, so 100 machines working together still take 5 minutes.'
  },
  {
    id: 'l5',
    prompt: 'You overtake the person in 2nd place during a calm morning jog. What place are you in now?',
    options: ['1st place', '2nd place', '3rd place', 'Last place'],
    answer: 1,
    hint: 'You swapped spots with the person in 2nd—did you pass 1st yet?',
    explanation: 'When you pass the runner in 2nd place, you take their 2nd place spot!'
  },
  {
    id: 'l6',
    prompt: 'What comes next in this sneaky sequence: J, F, M, A, M, J, ?',
    options: ['S', 'J', 'A', 'D'],
    answer: 1,
    hint: 'Say them out loud with a calendar in mind.',
    explanation: 'First letters of the months: January, February, March, April, May, June, July (J)!'
  },
  {
    id: 'l7',
    prompt: 'A snail climbs 3 feet up a bamboo stalk during the day, then slips 2 feet back at night. If the stalk is 5 feet tall, on which day does it reach the top?',
    options: ['Day 5', 'Day 4', 'Day 3', 'Day 2'],
    answer: 2,
    hint: 'Once it reaches 5 feet during the day, it does not slip back down!',
    explanation: 'End of Day 1: 1 ft. End of Day 2: 2 ft. During Day 3 it climbs +3 ft to reach 5 ft!'
  },
  {
    id: 'l8',
    prompt: 'The tea is in one of two boxes. Box A says "The tea is in here." Box B says "Only one label is true." If exactly ONE label is true, where is the tea?',
    options: ['Box A', 'Box B', 'Neither box', 'Both boxes'],
    answer: 1,
    hint: 'Test if Box A could be true—if Box A is true, what does that make Box B?',
    explanation: 'If Box A were true, Box B ("only one is true") would ALSO be true—a contradiction! So Box A is false and the tea is in Box B.'
  },
  {
    id: 'l9',
    prompt: 'What gets wetter the more it dries?',
    options: ['A sponge', 'A towel', 'A river', 'A raincloud'],
    answer: 1,
    hint: 'Think about what you use right after washing your face.',
    explanation: 'A towel gets wetter as it dries you off.'
  },
  {
    id: 'l10',
    prompt: 'Next in sequence: 1, 11, 21, 1211, 111221, ...',
    options: ['312211', '122111', '211211', '111222'],
    answer: 0,
    hint: 'Read each number aloud by counting digits ("one 1", "two 1s"...).',
    explanation: 'Look-and-say sequence! 111221 has "three 1s, two 2s, one 1" -> 312211.'
  },
  {
    id: 'l11',
    prompt: 'All tulips in this garden are yellow. Some yellow flowers need shade. Which statement MUST be true?',
    options: [
      'All tulips need shade',
      'Some tulips definitely need shade',
      'Every tulip is yellow',
      'No yellow flowers need sun'
    ],
    answer: 2,
    hint: 'Watch out for "some" traps—stick strictly to what is guaranteed.',
    explanation: 'Only "Every tulip is yellow" is guaranteed; the shaded yellow flowers could be sunflowers or daisies.'
  },
  {
    id: 'l12',
    prompt: 'A clock shows 3:15. What is the angle between the hour hand and the minute hand?',
    options: ['0 degrees', '7.5 degrees', '15 degrees', '22.5 degrees'],
    answer: 1,
    hint: 'At 3:15, the minute hand is at 3, but has the hour hand stayed completely still since 3:00?',
    explanation: 'The hour hand moves 30° per hour, so in 15 minutes (1/4 hour) it moves 7.5° past the 3!'
  }
];

function pickLogicCard(level) {
  if(level>2 || Math.random()<.88){
    const a=2+Math.floor(Math.random()*(level*3+16)), b=a+2+Math.floor(Math.random()*18);
    const start=Math.floor(Math.random()*7),days=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
    const n=a*b+level;
    const generated=[
      ['Today is '+days[start]+'. Which day is it in '+n+' days?',days[(start+n)%7],days,'Remove full weeks. Move forward '+(n%7)+' days.'],
      ['A line has '+n+' people. You are number '+a+' from the front. What number are you from the back?',n-a+1,[n-a,n-a+1,n-a+2,n+a],'Count the people behind you, then include yourself.'],
      [a+' printers each print '+b+' pages in one minute. How many minutes for '+(a*b*b)+' pages together?',b,[a,b,b+1,a*b],'First work out how many pages all the printers make in a minute.'],
      ['A jar holds '+n+' marbles. You give away '+b+' and put back '+a+'. How many are in the jar now?',n-b+a,[n-b+a,n+b-a,n+a,n-b],'Subtract what left the jar, then add what came back.'],
      ['There are '+(a+b)+' bikes and tricycles with '+(2*a+3*b)+' wheels. How many tricycles?',b,[a,b,a+b,b+1],'Count two wheels per vehicle. Each extra wheel means one tricycle.']
    ];
    const [prompt,right,pool,hint]=generated[Math.floor(Math.random()*(level<3?4:5))];
    const options=[right,...pool.filter(v=>v!==right).sort(()=>Math.random()-.5).slice(0,3)].sort(()=>Math.random()-.5);
    return {id:'generated-'+prompt,prompt,options,answer:options.indexOf(right),hint,explanation:hint+' Answer: '+right+'.'};
  }
  const seen = getState().seenLogicIds || [];
  const unseen = LOGIC_DECK.filter((c) => !seen.includes(c.id));
  const pool = unseen.length > 0 ? unseen : LOGIC_DECK;
  return pool[Math.floor(Math.random() * pool.length)];
}

export function mountLogicFlip(container, { fail, onComplete, markBrainSpark = true, win = recordGameWin, level = getEffectiveLevel() } = {}) {
  let card = fresh('logic',()=>pickLogicCard(level),c=>c.prompt);
  let solved = false;
  let attempts = 0;
  let showHint = false;


  function render() {
    container.innerHTML = `
      <div class="arena-top">
        <div>
          <span class="game-chip chip-butter">Logic Flip</span>
          <div class="small muted">Read the clues. Tap the one answer that fits.</div>
        </div>
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          <button type="button" class="pill-btn" id="lf-new">Change riddle</button>
          <button type="button" class="pill-btn soft-butter" id="lf-hint-btn">Gentle Hint</button>
        </div>
      </div>

      <p style="font-size:1.05rem; line-height:1.55; font-weight:600; margin:10px 0 6px;">${card.prompt}</p>

      <div class="choice-stack">
        ${card.options
          .map((opt, idx) => `<button type="button" class="choice-btn" data-idx="${idx}">${opt}</button>`)
          .join('')}
      </div>

      ${showHint ? `<div class="feedback-note"><strong>Hint:</strong> ${card.hint}</div>` : ''}
      <div id="lf-feedback"></div>
    `;

    container.querySelector('#lf-new').onclick=()=>{
      if(solved)return;
      const next=pickLogicCard(level);
      card=next.id===card.id ? LOGIC_DECK[(LOGIC_DECK.indexOf(card)+1)%LOGIC_DECK.length] : next;
      attempts=0; showHint=false; render();
    };
    container.querySelector('#lf-hint-btn').addEventListener('click', () => {
      playTap('hint');
      if(solved)return;
      attempts++;showHint = true;
      render();
    });

    container.querySelectorAll('.choice-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (solved) return;
        const idx = Number(btn.dataset.idx);
        if (idx === card.answer) {
          solved = true;
          btn.classList.add('correct');
          playWin();
          markLogicSeen(card.id);
          win({
            axis: 'logic',
            solvedFirstTry: attempts === 0,
            markBrainSpark
          });
          const fb = container.querySelector('#lf-feedback');
          fb.innerHTML = `
            <div class="feedback-note">
              <strong>${pickLine('win')}</strong><br/>
              <span class="small muted">${card.explanation}</span>
              <div style="margin-top:12px;">
                <button type="button" class="pill-btn primary" id="lf-next">Continue</button>
              </div>
            </div>
          `;
          fb.querySelector('#lf-next').addEventListener('click', () => {
            if (onComplete) onComplete({ axis: 'logic' });
          });
        } else {
          attempts += 1;
          btn.classList.add('gentle-wrong');
          if(fail)return fail();
          document.dispatchEvent(new CustomEvent('frosta-miss',{detail:'logic'}));
          playGentleNudge();
          const fb = container.querySelector('#lf-feedback');
          fb.innerHTML = `<div class="feedback-note">${pickLine('miss')}</div>`;
        }
      });
    });
  }

  render();
}
