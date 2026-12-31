/**
 * Downloads the 3D code, the muscle anatomy head and the hands and feet together. Gives a function that builds a figure on a canvas, like `createMannequin` in scene.js.
 * Plain ones are good enough when the others can't be downloaded.
 */
export async function loadFigure() {
  const [{ createMannequin }, head, limbs] = await Promise.all([import('./scene.js'), import('./head.js').then(({ loadHead }) => loadHead()).catch(() => undefined), import('./limbs.js').then(({ loadLimbs }) => loadLimbs()).catch(() => undefined)])
  return (canvas, name, options) => createMannequin(canvas, name, { ...options, head, limbs })
}
