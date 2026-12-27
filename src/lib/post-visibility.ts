// Shared by the site build and scripts/article/*.mjs, which run it directly in
// Node: keep this file free of imports and of syntax that needs compiling.

/** The calendar day it is in Taiwan now, as yyyy-MM-dd. Post dates mean Taiwan dates. */
export const todayInTaipei = (now: Date = new Date()): string => (
  new Date(now.getTime() + 8 * 60 * 60 * 1000).toISOString().slice(0, 10)
);

/** Only a missing or false `draft` publishes, so a typo such as `draft: yes!` stays hidden. */
export const isDraft = (draft: unknown): boolean => !(
  draft === undefined || draft === null || draft === false
);

/** Whether a post may appear on the site: not a draft, and its date has come. */
export const isPublished = (
  { draft, date }: { draft?: unknown; date: string },
  today: string = todayInTaipei(),
): boolean => !isDraft(draft) && date <= today;
