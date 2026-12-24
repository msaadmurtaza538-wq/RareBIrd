const BLOCKED_TERMS = [
  'fuck',
  'shit',
  'bitch',
  'asshole',
  'bastard',
  'cunt',
  'dick',
  'pussy',
  'nigger',
  'nigga',
  'faggot',
  'retard',
  'whore',
  'slut',
  'nazi',
  'hitler',
  'kike',
  'spic',
  'chink',
];

const LEET_MAP: Record<string, string> = {
  '0': 'o',
  '1': 'i',
  '3': 'e',
  '4': 'a',
  '5': 's',
  '7': 't',
  '@': 'a',
  '$': 's',
};

export function normalizeForFilter(input: string): string {
  const lowered = input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  const deLeeted = lowered
    .split('')
    .map((ch) => LEET_MAP[ch] ?? ch)
    .join('');

  return deLeeted.replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

export function containsProfanity(input: string): boolean {
  const normalized = normalizeForFilter(input);
  if (!normalized) return false;

  const tokens = normalized.split(' ');
  const compact = tokens.join('');
  const wildcardSource = input.toLowerCase().replace(/[^a-z0-9*]/g, '');

  for (const term of BLOCKED_TERMS) {
    if (tokens.includes(term)) return true;
    if (term.length >= 4 && compact.includes(term)) return true;
    if (term.length >= 4 && wildcardSource.includes('*')) {
      const escaped = term
        .split('')
        .map((ch) => `[${ch}*]`)
        .join('');
      const re = new RegExp(`^${escaped}$`);
      const parts = input.toLowerCase().split(/\s+/);
      if (parts.some((p) => p.includes('*') && re.test(p.replace(/[^a-z0-9*]/g, '')))) {
        return true;
      }
    }
  }
  return false;
}
