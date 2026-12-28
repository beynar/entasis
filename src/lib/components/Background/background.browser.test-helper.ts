import { expect } from 'vitest';

/** What comes true once the page has drawn, which takes a while where many tests run at once. */
export const soon = <T>(read: () => T) => expect.poll(read, { timeout: 10_000 });
