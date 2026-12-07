export { getFlagURL } from '@joewdavies/minigame-kit';

export function countryCodeToEmoji(code: string) {
  if (!code || code.length !== 2) return '';
  // convert 'US' -> 🇺🇸
  const OFFSET = 0x1f1e6 - 65;
  return String.fromCodePoint(
    code.toUpperCase().charCodeAt(0) + OFFSET,
    code.toUpperCase().charCodeAt(1) + OFFSET
  );
}