/*
 * The two guards the kit asks for, set before the first paint.
 *
 * m-enter: the hero's words wait for motion.js instead of flashing; the 700ms
 * mark fades them in if the script is late (references/motion.md).
 * mo-js: the same shape for the dealt moment, so a slow module never leaves a
 * picture hidden (2500ms).
 */
document.documentElement.classList.add("m-enter");
setTimeout(function () {
  document.documentElement.classList.add("m-enter-done");
}, 700);

document.documentElement.classList.add("mo-js");
setTimeout(function () {
  document.documentElement.classList.add("mo-safe");
}, 2500);
