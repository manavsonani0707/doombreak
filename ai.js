const KEY_STORAGE = 'mindsip_gemini_key_v1';
const MODELS_URL = 'https://generativelanguage.googleapis.com/v1beta/models';
let workingModel = '';

// Only use stable, numbered Flash text models listed for the supplied key.
// Prefer lightweight models for these short prompts. A listing alone isn't a successful test.
async function listTextModels(apiKey) {
  const names = new Set();
  let token = '';
  do {
    const url = new URL(MODELS_URL);
    url.searchParams.set('pageSize', '1000');
    if (token) url.searchParams.set('pageToken', token);
    const res = await fetch(url, {
      headers: { 'x-goog-api-key': apiKey },
      cache: 'no-store'
    });
    if (!res.ok) throw apiError(res.status, 'listing models');
    const data = await res.json();
    for (const model of data.models || []) {
      if (model.supportedGenerationMethods?.includes('generateContent') &&
          /^models\/gemini-\d+(?:\.\d+)?-flash(?:-lite)?$/.test(model.name) &&
          model.name !== 'models/gemini-2.5-flash') {
        names.add(model.name.slice('models/'.length));
      }
    }
    token = data.nextPageToken;
  } while (token);
  return [...names].sort((a, b) =>
    Number(b.endsWith('-lite')) - Number(a.endsWith('-lite')) ||
    b.localeCompare(a, 'en', { numeric: true })
  );
}

function apiError(status, stage) {
  const hint = {
    400: 'Check the key and request settings.',
    401: 'Check the API key.',
    403: 'Check project permissions and key restrictions.',
    429: 'Check your project quota or try again later.'
  }[status] || 'Check your Google AI Studio project and try again.';
  return new Error(`Gemini HTTP ${status} while ${stage}. ${hint}`);
}

let serverProxyAvailable = false;

export function getSavedApiKey() {
  try {
    return localStorage.getItem(KEY_STORAGE) || '';
  } catch {
    return '';
  }
}

export function saveApiKey(key) {
  try {
    const trimmed = key.trim();
    if (!trimmed) {
      workingModel = '';
      localStorage.removeItem(KEY_STORAGE);
    } else {
      localStorage.setItem(KEY_STORAGE, trimmed);
    }
  } catch {
    // Ignore storage issues
  }
}

export async function probeServerProxy() {
  try {
    const res = await fetch('./api/health');
    if (!res.ok) return false;
    const ctype = res.headers.get('content-type') || '';
    if (!ctype.includes('application/json')) return false;
    const data = await res.json();
    serverProxyAvailable = Boolean(data && data.aiProxyReady);
    return serverProxyAvailable;
  } catch {
    serverProxyAvailable = false;
    return false;
  }
}

export function isAiConfigured() {
  return Boolean(getSavedApiKey() || serverProxyAvailable);
}

export function buildPromptForTask(task, payload = {}) {
  if (task === 'riddle') {
    return {
      expectJson: true,
      prompt: `Create 1 clever, lighthearted IQ or lateral-thinking riddle for a calm anti-doomscrolling app called MindSip.
Avoid clichés you already used recently: ${(payload.recentPrompts || []).slice(-3).join(' | ') || 'none'}.
Return ONLY valid JSON with this exact shape:
{
  "prompt": "short 1-2 sentence question",
  "options": ["option A", "option B", "option C", "option D"],
  "answer": 0,
  "hint": "one gentle helpful clue",
  "explanation": "one short friendly explanation"
}`
    };
  }

  if (task === 'insight') {
    const { minutesReclaimed = 0, scrollCravingsBeat = 0, axes = {}, topTrigger = 'autopilot' } = payload;
    return {
      expectJson: false,
      prompt: `You are Nori, a calm, witty, zero-guilt minimalist pebble mascot helping a human reduce 7-8 hour social media scrolling habits.
User stats: ${minutesReclaimed} minutes reclaimed, ${scrollCravingsBeat} cravings beat, top scroll trigger: "${topTrigger}", 5-axis scores: ${JSON.stringify(axes)}.
Write 2 short, warm, funny-but-kind sentences encouraging them and suggesting one tiny real-world micro-action today.`
    };
  }

  // Default: witty greeting / scroll-breaker cheer
  const { period = 'today', context = 'general' } = payload;
  return {
    expectJson: false,
    prompt: `You are part of the Doomsday Squad (Victor Doom-Break & OG Thunder Bro) inside DoomBreak, a Gen-Z stress-relief & brain IQ app helping users quit 7-hour social media scrolling.
Time of day: ${period}. Context: ${context}.
Write ONE short, funny, Gen-Z encouraging sentence (max 24 words) that helps them smile and avoid doomscrolling without guilt.`
  };
}

async function callDirectGemini(apiKey, promptText, expectJson, testing = false) {
  const body = {
    contents: [{ parts: [{ text: promptText }] }],
    generationConfig: {
      temperature: 0.85,
      ...(expectJson ? { responseMimeType: 'application/json' } : {})
    }
  };

  // Recheck the available models on every setup test or after an unavailable model.
  const send = model => fetch(`${MODELS_URL}/${model}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify(body)
  });

  const cached = testing ? '' : workingModel;
  const choices = cached ? [cached] : await listTextModels(apiKey);
  for (const model of choices) {
    const res = await send(model);
    if (res.status === 404) {
      if (model === cached) {
        workingModel = '';
        choices.push(...(await listTextModels(apiKey)).filter(name => name !== cached));
      }
      continue;
    }
    if (!res.ok) throw apiError(res.status, 'calling ' + model);
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts
      ?.filter(part => !part.thought).map(part => part.text || '').join('').trim();
    if (!text) throw new Error('No text returned by ' + model + '.');
    workingModel = model;
    return text;
  }
  throw new Error('No usable stable Gemini Flash text model found for this project. Check AI Studio model access.');
}

export async function callNoriAI(task, payload = {}) {
  const key = getSavedApiKey();
  const { prompt, expectJson } = buildPromptForTask(task, payload);

  let rawText = '';
  if (key) {
    rawText = await callDirectGemini(key, prompt, expectJson);
  } else if (serverProxyAvailable) {
    const res = await fetch('./api/nori', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ task, payload })
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `Proxy error (${res.status})`);
    }
    const data = await res.json();
    rawText = data.text || '';
  } else {
    throw new Error('Google AI Studio is not connected yet.');
  }

  if (!expectJson) return rawText;

  const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  const parsed = JSON.parse(cleaned);
  if (
    !parsed ||
    typeof parsed.prompt !== 'string' ||
    !Array.isArray(parsed.options) ||
    parsed.options.length !== 4 ||
    typeof parsed.answer !== 'number'
  ) {
    throw new Error('AI returned an unexpected riddle format');
  }
  return parsed;
}

export async function testGeminiConnection(apiKey) {
  const reply = await callDirectGemini(
    apiKey.trim(),
    'Say "Nori is awake and ready to fight doomscrolling!" in 10 words or fewer.',
    false,
    true
  );
  return { reply, model: workingModel };
}
