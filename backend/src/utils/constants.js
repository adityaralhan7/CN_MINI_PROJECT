// List of prohibited websites that students must not access during exams
// These are AI/generative tools commonly used for cheating
const PROHIBITED_DOMAINS = [
  // OpenAI - ChatGPT
  'chatgpt.com',
  'chat.openai.com',
  'openai.com',

  // Google - Gemini / Bard
  'gemini.google.com',
  'bard.google.com',
  'notebooklm.google.com',

  // Anthropic - Claude
  'claude.ai',
  'claude.com',

  // Microsoft - Copilot
  'copilot.microsoft.com',
  'bing.com/chat',

  // Other AI Assistants
  'deepseek.com',
  'chat.deepseek.com',
  'grok.com',
  'perplexity.ai',
  'poe.com',
  'phind.com',
  'you.com',
  'blackbox.ai',

  // Content Generation Tools
  'character.ai',
  'jasper.ai',
  'writesonic.com',
  'copy.ai',
  'merlin.fo',
  'consensus.app',
];

function normalizeHostname(input) {
  if (!input) return '';

  return String(input)
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .split('/')[0]
    .split(':')[0];
}

function isProhibitedHostname(hostname) {
  const normalizedHostname = normalizeHostname(hostname);

  if (!normalizedHostname) return false;

  return PROHIBITED_DOMAINS.some(
    (domain) => normalizedHostname === domain || normalizedHostname.endsWith(`.${domain}`)
  );
}

function normalizeWebsiteUrl(inputUrl) {
  if (!inputUrl) return '';

  try {
    const parsedUrl = new URL(inputUrl);
    const port = parsedUrl.port ? `:${parsedUrl.port}` : '';
    return `${parsedUrl.protocol}//${parsedUrl.hostname}${port}`;
  } catch (error) {
    const hostname = normalizeHostname(inputUrl);
    return hostname ? `https://${hostname}` : String(inputUrl);
  }
}

module.exports = {
  PROHIBITED_DOMAINS,
  normalizeHostname,
  isProhibitedHostname,
  normalizeWebsiteUrl,
};
