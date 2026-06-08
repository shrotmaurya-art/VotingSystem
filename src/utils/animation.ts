/**
 * Applies a CSS animation class to an element, forcing a reflow to ensure
 * the animation restarts if the class was already present.
 * 
 * @param element The DOM element to animate
 * @param animationClass The CSS class containing the animation
 * @param durationMs Optional duration after which to clean up the class
 */
export function applyAnimation(
  element: HTMLElement | null,
  animationClass: string,
  durationMs?: number
): void {
  if (!element) return;

  // Remove the class if it exists
  element.classList.remove(animationClass);

  // Force a DOM reflow so the browser registers the removal
  // This is required for CSS animations to restart reliably
  void element.offsetWidth;

  // Add the class back
  element.classList.add(animationClass);

  // If a duration is provided, clean up after the animation completes
  if (durationMs) {
    setTimeout(() => {
      if (element) {
        element.classList.remove(animationClass);
      }
    }, durationMs);
  }
}
