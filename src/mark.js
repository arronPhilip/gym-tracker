// The logo: a T with muscle stripes curving down from under its arms. Drawn in a box of 100 by 100, where it covers MARK_BOX.
export const MARK_BOX = '3 9 94 86'
/** One stripe on each side, thick enough for small sizes such as the menu and the icons. */
export const SMALL_MARK = {
  body: 'M3 9H97V21.5H82.5A24 24 0 0 0 58.5 45.5V95H41.5V45.5A24 24 0 0 0 17.5 21.5H3Z', width: 11,
  stripes: ['M5.6 32H17.5A13.5 13.5 0 0 1 31 45.5V74M94.4 32H82.5A13.5 13.5 0 0 0 69 45.5V74'],
}
/** Two stripes on each side, for large sizes. */
export const LARGE_MARK = {
  body: 'M3 9H97V21.5H80.75A24 24 0 0 0 56.75 45.5V95H43.25V45.5A24 24 0 0 0 19.25 21.5H3Z', width: 7.6,
  stripes: ['M5.6 29.1H19.25A16.4 16.4 0 0 1 35.65 45.5V80M94.4 29.1H80.75A16.4 16.4 0 0 0 64.35 45.5V80', 'M8.2 40.5H19.25A5 5 0 0 1 24.25 45.5V60M91.8 40.5H80.75A5 5 0 0 0 75.75 45.5V60'],
}
