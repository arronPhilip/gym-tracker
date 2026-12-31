/**
 * Downloads the 3D code and the muscle anatomy head together. Gives a function that builds a figure on a canvas, like `createMannequin` in scene.js.
 * The plain head is good enough when the other one can't be downloaded.
 */
export async function loadFigure() {
  const [{ createMannequin }, head] = await Promise.all([import('./scene.js'), import('./head.js').then(({ loadHead }) => loadHead()).catch(() => undefined)])
  return (canvas, name, options) => createMannequin(canvas, name, { ...options, head })
}
