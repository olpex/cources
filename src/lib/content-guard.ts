/**
 * Overwrite guard for the single shared `site_content` row.
 *
 * The row is one JSON array (~5 MB) rewritten whole on every save. A failed read
 * used to be treated as "empty database", so the bundled seed (a stale 9-module
 * copy) was published over 49 modules of real content. These helpers let the
 * store refuse that kind of write.
 */

export function countModules(courses: ReadonlyArray<{ modules?: unknown[] }>): number {
  return courses.reduce((n, c) => n + (c.modules?.length ?? 0), 0);
}

/**
 * True when a save would drop most of the content at once.
 * Removing one module changes the count by one, so half is a wide margin that
 * only catches catastrophic replacements (seed/legacy fallbacks).
 */
export function isSuspiciousShrink(previousModules: number, nextModules: number): boolean {
  return previousModules >= 6 && nextModules < previousModules / 2;
}

/**
 * Guests and students receive course cards without modules. Only content read
 * with teacher rights is complete, so only that copy may be written back.
 */
export function mayWriteContent(state: { readFailed: boolean; readAsEditor: boolean }): boolean {
  return !state.readFailed && state.readAsEditor;
}
