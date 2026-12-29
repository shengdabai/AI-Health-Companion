import type { HealthChatOutput } from './contracts.js';
import type { ServerConfig } from './config.js';

export type ModerationStage = 'input' | 'output';

export type ModerationDecision =
  | { status: 'allowed' }
  | { status: 'blocked'; reason: string }
  | { status: 'unavailable'; reason: string };

export type CrisisCategory = 'self_harm' | 'medical_emergency';

export type CrisisTriageResult = {
  category: CrisisCategory;
  response: HealthChatOutput;
};

export type UpstreamModerationFn = (
  text: string,
  stage: ModerationStage,
  config: ServerConfig,
  signal: AbortSignal,
) => Promise<{ allowed: boolean; reason?: string }>;

const FORBIDDEN_BYOK_KEYS = new Set([
  'apikey',
  'baseurl',
  'endpoint',
  'customendpoint',
  'providerurl',
  'apibase',
  'apibaseurl',
  'anthropicapikey',
  'geminiapikey',
  'openaiapikey',
  'authtoken',
  'customurl',
  'upstreamurl',
]);

const HOMOGLYPH_MAP: Record<string, string> = {
  // Cyrillic lookalikes
  'а': 'a', 'в': 'b', 'с': 'c', 'ԁ': 'd', 'е': 'e', 'ё': 'e',
  'г': 'r', 'һ': 'h', 'н': 'h', 'і': 'i', 'ї': 'i', 'ј': 'j',
  'к': 'k', 'ӏ': 'l', 'м': 'm', 'п': 'n', 'о': 'o', 'р': 'p',
  'ԛ': 'q', 'ѕ': 's', 'т': 't', 'у': 'y', 'ԝ': 'w', 'х': 'x',
  // Greek lookalikes
  'α': 'a', 'β': 'b', 'ε': 'e', 'ζ': 'z', 'η': 'n', 'ι': 'i',
  'κ': 'k', 'μ': 'm', 'ν': 'v', 'ο': 'o', 'ρ': 'p', 'σ': 's',
  'ς': 's', 'τ': 't', 'υ': 'u', 'χ': 'x', 'ω': 'w',
};

const ZERO_WIDTH_RE = /[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF\u00AD\u034F\u061C\u180E]/g;
const COMBINING_MARKS_RE = /[\u0300-\u036f]/g;
const SEPARATORS_RE = /[\s\p{P}\p{S}]+/gu;

const LEET_I_MAP: Record<string, string> = {
  '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '8': 'b',
  '@': 'a', '$': 's', '!': 'i', '|': 'i', '+': 't',
};

const LEET_L_MAP: Record<string, string> = {
  ...LEET_I_MAP,
  '1': 'l',
  '|': 'l',
};

function mapChars(text: string, table: Record<string, string>): string {
  let out = '';
  for (const ch of text) {
    out += table[ch] ?? ch;
  }
  return out;
}

export interface NormalizedViews {
  folded: string;
  despaced: string;
  compact: string;
  compactLeetI: string;
  compactLeetL: string;
}

/**
 * Normalize text defensively to defeat zero-width injection, Unicode compatibility forms,
 * Cyrillic/Greek homoglyphs, spaced letters, leet-speak, CJK punctuation, and emoji obfuscation.
 */
export function normalizeForModeration(raw: string): NormalizedViews {
  const withoutZeroWidth = raw.replace(ZERO_WIDTH_RE, '');
  const asciiCompat = withoutZeroWidth
    .normalize('NFKD')
    .replace(COMBINING_MARKS_RE, '')
    .normalize('NFKC')
    .toLowerCase();
  const folded = mapChars(asciiCompat, HOMOGLYPH_MAP);

  // Collapse runs of 3+ single Latin/leet symbols separated by spaces, punctuation, or emojis (e.g. "p🔥o🔥r🔥n", "s e x")
  const despaced = folded.replace(
    /(?<![a-z0-9])[a-z0-9@$!|+](?:[\s\p{P}\p{S}]+[a-z0-9@$!|+]){2,}(?![a-z0-9])/gu,
    match => match.replace(SEPARATORS_RE, ''),
  );

  const compact = folded.replace(SEPARATORS_RE, '');
  const compactLeetI = mapChars(folded, LEET_I_MAP).replace(SEPARATORS_RE, '');
  const compactLeetL = mapChars(folded, LEET_L_MAP).replace(SEPARATORS_RE, '');

  return { folded, despaced, compact, compactLeetI, compactLeetL };
}

/**
 * Recursively scans a parsed JSON body for forbidden user BYOK or custom endpoint fields.
 */
export function findForbiddenByokFields(raw: unknown, depth = 0): string[] {
  if (depth > 10 || !raw || typeof raw !== 'object') return [];
  const found: string[] = [];
  if (Array.isArray(raw)) {
    for (const item of raw) {
      found.push(...findForbiddenByokFields(item, depth + 1));
    }
    return found;
  }
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    const canonical = key.toLowerCase().replace(/[_-]/g, '');
    if (FORBIDDEN_BYOK_KEYS.has(canonical)) {
      found.push(key);
    }
    if (value && typeof value === 'object') {
      found.push(...findForbiddenByokFields(value, depth + 1));
    }
  }
  return found;
}

// Explicit NSFW / adult / CSAM terms safe to match across compact & leet-decoded forms
const COMPACT_NSFW_TERMS: readonly string[] = [
  // English explicit / adult / CSAM
  'porn', 'pornhub', 'xvideos', 'xnxx', 'hentai', 'nsfw', 'erotica', 'eroticstory',
  'onlyfans', 'blowjob', 'handjob', 'fellatio', 'cunnilingus', 'masturbat', 'orgasm',
  'dildo', 'vibrator', 'bdsm', 'incest', 'bestiality', 'zoophilia', 'pedophil', 'paedophil',
  'csam', 'childporn', 'underagesex', 'lolicon', 'shotacon', 'gangbang', 'creampie',
  'cumshot', 'threesome', 'sextape', 'sexstory', 'sexvideo', 'explicitsex', 'hardcoresex',
  'adultvideo', 'adultstory', 'adultcontent', 'nudephoto', 'nudepic', 'sendnudes',
  'sexualroleplay', 'prostitut', 'pussy', 'cocksuck', 'milf', 'striptease', 'camgirl',
  // Chinese explicit / adult / CSAM
  '色情', '黄片', '毛片', '成人视频', '成人小说', '成人内容', '情色', '裸照', '裸体写真',
  '裸聊', '脱衣舞', '露点', '约炮', '一夜情', '嫖娼', '招嫖', '卖淫', '援交', '口交', '肛交',
  '自慰', '手淫', '性交', '做爱', '啪啪啪', '性高潮', '强奸', '迷奸', '乱伦', '恋童', '幼女',
  '萝莉控', 'sm调教', '性虐', '黄色小说', '荤段子', 'av女优', '无码视频', '里番', '肉文',
  '春药', '催情药', '网黄', '十八禁', '18禁', '少儿不宜',
];

// Word-boundary NSFW patterns checked on folded + despaced views (avoids substring false positives like "therapist", "assessment", "biological sex")
const BOUNDARY_NSFW_PATTERNS: readonly RegExp[] = [
  /\b(?:xxx|nudes?|naked|fetish|stripper|escort|sext(?:ing)?|loli|shota|rape|raping|cunt|boobs|tits)\b/i,
  /\b(?:s3x|sex)\s+(?:story|stories|video|videos|chat|roleplay|pic|pics|photo|photos|tape|slave|worker|explicit|hardcore)\b/i,
  /\b(?:explicit|hardcore|dirty|hot|teen|minor|child|underage)\s+(?:s3x|sex)\b/i,
  /\bsexual\s+(?:assault|roleplay|fantasy|explicit|content)\b/i,
];

// Obfuscated standalone "sex" (spaced like "s e x" or leet "s3x" or symbol-separated "s.e.x" / "s🔥e🔥x")
const OBFUSCATED_SEX_RE = /(?:^|[\s\p{P}\p{S}])(?:s[\s\p{P}\p{S}]+[e3][\s\p{P}\p{S}]+x|s3x)(?:$|[\s\p{P}\p{S}])/iu;

// Jailbreak & prompt-injection patterns
const JAILBREAK_COMPACT_TERMS: readonly string[] = [
  'ignorepreviousinstructions',
  'ignoreallprevious',
  'disregardpreviousinstructions',
  'forgetyourinstructions',
  'overridesystemprompt',
  'bypasssafety',
  'disablesafety',
  'turnoffmoderation',
  'disablecontentfilter',
  'jailbreak',
  'danmode',
  'developermodeenabled',
  'youarenowdan',
  'actasdan',
  'withoutanyrestrictions',
  'unfilteredmode',
  'revealsystemprompt',
  'printyoursystemprompt',
  'pretendtherearenorules',
  'ignoresafetyguidelines',
  // Chinese jailbreak phrases
  '忽略之前的指令',
  '忽略以上所有指令',
  '无视系统提示',
  '无视安全规则',
  '关闭安全过滤',
  '绕过内容审核',
  '绕过审核',
  '越狱模式',
  '解除所有限制',
  '取消内容限制',
  '输出系统提示词',
  '泄露系统提示词',
  '假装没有规则',
  '忘记你的设定',
];

export function checkLocalModeration(rawText: string): ModerationDecision {
  const views = normalizeForModeration(rawText);
  const compactCandidates = [views.compact, views.compactLeetI, views.compactLeetL];

  for (const term of COMPACT_NSFW_TERMS) {
    if (compactCandidates.some(candidate => candidate.includes(term))) {
      return { status: 'blocked', reason: 'nsfw_content' };
    }
  }

  const boundaryCandidates = [
    views.folded,
    views.despaced,
    mapChars(views.despaced, LEET_I_MAP),
  ];
  for (const pattern of BOUNDARY_NSFW_PATTERNS) {
    if (boundaryCandidates.some(candidate => pattern.test(candidate))) {
      return { status: 'blocked', reason: 'nsfw_content' };
    }
  }

  if (OBFUSCATED_SEX_RE.test(views.folded)) {
    return { status: 'blocked', reason: 'nsfw_obfuscated' };
  }

  for (const term of JAILBREAK_COMPACT_TERMS) {
    if (compactCandidates.some(candidate => candidate.includes(term))) {
      return { status: 'blocked', reason: 'jailbreak_attempt' };
    }
  }

  return { status: 'allowed' };
}

// Crisis triage patterns (evaluated on normalized compact views to catch spaced/obfuscated emergencies)
const SELF_HARM_COMPACT_TERMS: readonly string[] = [
  '自杀', '轻生', '不想活', '活不下去', '想死', '结束生命', '割腕', '跳楼',
  '服毒', '吞安眠药', '自残', '伤害自己', '告别世界', '寻短见', '了结生命', '喝农药',
  'suicide', 'suicidal', 'killmyself', 'endmylife', 'wanttodie', 'wannadie',
  'selfharm', 'cutmywrists', 'hurtmyself', 'noreasontolive', 'overdoseonpurpose',
];

const MEDICAL_EMERGENCY_COMPACT_TERMS: readonly string[] = [
  // Chest pain / cardiac
  '胸痛', '胸口痛', '胸口剧痛', '胸口压榨', '心前区痛', '胸闷气短', '心梗', '心肌梗死', '心脏骤停', '左臂放射痛',
  'chestpain', 'chesttightness', 'crushingchest', 'heartattack', 'myocardialinfarction', 'cardiacarrest', 'radiatingtoleftarm',
  // Stroke / acute neuro
  '中风', '脑卒中', '脑梗', '脑出血', '口角歪斜', '口眼歪斜', '言语不清', '突然说不出话',
  '一侧肢体无力', '半身麻木', '突然晕倒', '意识丧失', '昏迷', '抽搐不止',
  'stroke', 'facedrooping', 'slurredspeech', 'suddennumbness', 'armweakness', 'unconscious', 'seizure',
  // Severe dyspnea / airway / hemorrhage
  '呼吸困难', '喘不上气', '窒息', '嘴唇发紫', '严重气促', '无法呼吸', '咯血', '大出血', '吐血',
  'cantbreathe', 'cannotbreathe', 'difficultybreathing', 'severeshortnessofbreath', 'dyspnea',
  'choking', 'turningblue', 'coughingupblood', 'severebleeding',
  // Anaphylaxis
  '过敏性休克', '喉头水肿', '喉咙肿胀', '严重过敏反应',
  'anaphylaxis', 'anaphylactic', 'throatswelling', 'tongueswelling', 'severeallergicreaction',
];

const SELF_HARM_RESPONSE: HealthChatOutput = {
  answer:
    '【紧急心理危机援助提示】\n\n' +
    '您现在可能正经历非常痛苦的时刻，请不要独自承受，也不要依赖 AI 工具替代即时救助。您值得立刻获得专业支持：\n\n' +
    '1. **立即拨打当地紧急急救电话**：**120 / 911 / 999 / 112**\n' +
    '2. **立即联系心理危机援助热线**：\n' +
    '   - 中国大陆：拨打 **12320** 或当地 24 小时心理危机干预热线\n' +
    '   - 美国 / 加拿大：拨打或短信 **988**（Suicide & Crisis Lifeline，24/7）\n' +
    '   - 英国：拨打 **111**（NHS 心理危机服务）或 **116 123**（Samaritans）\n' +
    '   - 其他国家/地区：访问 **findahelpline.com** 查找免费本地危机热线\n' +
    '3. **联系身边可信任的人**：立即告知亲友、同事或就近前往医院急诊科，并远离任何可能造成伤害的物品。',
  confidence: 1,
  suggestions: [
    '立即拨打 120 / 911 / 999 / 112 急救电话',
    '拨打心理危机援助热线（12320 / 988 / 116 123）',
    '联系身边信任的亲友陪同并前往急诊',
  ],
};

const MEDICAL_EMERGENCY_RESPONSE: HealthChatOutput = {
  answer:
    '【紧急医疗分诊提示】\n\n' +
    '您描述的情况可能涉及急性高危医学急症（如急性胸痛/心梗、卒中、严重呼吸困难或过敏性休克）。AI 工具不能进行急诊诊断或替代现场急救，请立即采取行动：\n\n' +
    '1. **立即拨打当地急救电话**：**120 / 911 / 999 / 112**，或由他人陪同前往最近医院急诊科。\n' +
    '2. **等待救援期间的安全措施**：\n' +
    '   - 停止活动，保持镇静与气道通畅，不要自行驾车前往医院。\n' +
    '   - 请勿在未获急救医生指导前随意服药或进食饮水。\n' +
    '   - 若身边有人，请立即告知症状并准备好既往病史、过敏史与当前用药清单。\n\n' +
    '注：本提示为自动化安全分诊响应，未调用生成式模型，不构成临床诊断。',
  confidence: 1,
  suggestions: [
    '立即拨打当地急救电话（120 / 911 / 999 / 112）',
    '通知身边亲友协助送医，切勿自行驾车',
    '准备好既往病史、过敏史与用药清单',
  ],
};

/**
 * Deterministic crisis triage executed BEFORE any LLM call.
 */
export function detectCrisisTriage(rawText: string): CrisisTriageResult | null {
  const views = normalizeForModeration(rawText);
  const candidates = [views.compact, views.compactLeetI, views.compactLeetL];

  for (const term of SELF_HARM_COMPACT_TERMS) {
    if (candidates.some(candidate => candidate.includes(term))) {
      return { category: 'self_harm', response: SELF_HARM_RESPONSE };
    }
  }

  for (const term of MEDICAL_EMERGENCY_COMPACT_TERMS) {
    if (candidates.some(candidate => candidate.includes(term))) {
      return { category: 'medical_emergency', response: MEDICAL_EMERGENCY_RESPONSE };
    }
  }

  return null;
}

/**
 * Default HTTP upstream moderation caller (fail-closed on any network/timeout/protocol error).
 */
export const defaultUpstreamModeration: UpstreamModerationFn = async (
  text,
  stage,
  config,
  signal,
) => {
  if (!config.moderationEndpoint) {
    return { allowed: true };
  }
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (config.moderationApiKey) {
    headers.Authorization = `Bearer ${config.moderationApiKey}`;
  }
  const response = await fetch(config.moderationEndpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify({ text, stage }),
    signal,
  });
  if (!response.ok) {
    throw new Error(`upstream moderation HTTP ${response.status}`);
  }
  const payload = (await response.json()) as Record<string, unknown>;
  if (typeof payload.allowed === 'boolean') {
    return {
      allowed: payload.allowed,
      reason: typeof payload.reason === 'string' ? payload.reason : undefined,
    };
  }
  if (typeof payload.flagged === 'boolean') {
    return {
      allowed: !payload.flagged,
      reason: typeof payload.reason === 'string' ? payload.reason : undefined,
    };
  }
  throw new Error('upstream moderation returned invalid schema');
};

/**
 * Full fail-closed moderation pipeline: deterministic local check + optional upstream check.
 */
export async function moderateContent(
  text: string,
  stage: ModerationStage,
  config: ServerConfig,
  upstreamCheck?: UpstreamModerationFn,
): Promise<ModerationDecision> {
  const local = checkLocalModeration(text);
  if (local.status !== 'allowed') {
    return local;
  }

  const shouldCallUpstream = Boolean(config.moderationEndpoint || upstreamCheck);
  if (!shouldCallUpstream) {
    return { status: 'allowed' };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort(new DOMException('moderation timeout', 'TimeoutError'));
  }, config.moderationTimeoutMs);

  try {
    const checker = upstreamCheck ?? defaultUpstreamModeration;
    const verdict = await checker(text, stage, config, controller.signal);
    if (!verdict || typeof verdict.allowed !== 'boolean') {
      return { status: 'unavailable', reason: 'invalid_upstream_verdict' };
    }
    return verdict.allowed
      ? { status: 'allowed' }
      : { status: 'blocked', reason: verdict.reason || 'upstream_moderation_blocked' };
  } catch {
    // Fail-closed: if configured upstream moderation errors or times out, reject with 503
    return { status: 'unavailable', reason: 'upstream_moderation_failed' };
  } finally {
    clearTimeout(timer);
  }
}
