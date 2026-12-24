// Control characters, and marks that reverse the direction of the text around them.
const UNSAFE_CHARACTERS = /[\p{Cc}\u202A-\u202E\u2066-\u2069]/gu;

/** Turns text into one tidy line, without repeated spaces or unsafe characters. */
export function toSingleLine(text: string): string {
  return text.replace(/\s+/g, ' ').replace(UNSAFE_CHARACTERS, '').trim();
}

/** Tidies a longer text and keeps its lines, but no more than one empty line in a row. */
export function toMessageText(text: string): string {
  return text
    .split(/\r?\n/)
    .map((line) => line.replace(UNSAFE_CHARACTERS, '').trimEnd())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Whether there is anything to see. Some characters, such as joiners, are invisible. */
export function hasVisibleText(text: string): boolean {
  return /[\p{L}\p{N}\p{P}\p{S}]/u.test(text);
}

/** Escapes text so that a regular expression matches it literally. */
export function escapeForRegExp(text: string): string {
  return text.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&');
}
