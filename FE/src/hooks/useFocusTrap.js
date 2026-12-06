import { useEffect } from 'react';

const FOCUSABLE =
  'button:not(:disabled), [href], input:not(:disabled):not([type="hidden"]), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

// Traps Tab navigation inside an open overlay and restores focus to the trigger on close.
export function useFocusTrap(containerRef, active) {
  useEffect(() => {
    if (!active) return;
    const prevFocus = document.activeElement;
    const el = containerRef.current;
    if (!el) return;

    const getFocusable = () =>
      Array.from(el.querySelectorAll(FOCUSABLE)).filter(
        (node) => node.offsetParent !== null || node.getClientRects().length > 0
      );

    // Move focus to the first autofocus element or container if nothing inside is focused yet.
    if (!el.contains(document.activeElement)) {
      const auto = el.querySelector('[autofocus]') || getFocusable()[0] || el;
      auto?.focus?.({ preventScroll: true });
    }

    const onKeyDown = (event) => {
      if (event.key !== 'Tab') return;
      const items = getFocusable();
      if (!items.length) {
        event.preventDefault();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && (document.activeElement === first || !el.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      if (prevFocus && typeof prevFocus.focus === 'function' && prevFocus.isConnected) {
        prevFocus.focus({ preventScroll: true });
      }
    };
  }, [containerRef, active]);
}
