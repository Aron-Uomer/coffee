/*
 * The build stamp the kit's unhashed assets are versioned with.
 *
 * See the note in routes/__root.tsx: /assets is cached immutably and these
 * filenames never change, so without a per-build query a CSS change never
 * reaches anyone who has already visited.
 */
declare const __BUILD_ID__: string;

export const buildId: string = __BUILD_ID__;

export const versioned = (path: string) => `${path}?v=${buildId}`;

export const adminCss = versioned("/assets/admin.css");
