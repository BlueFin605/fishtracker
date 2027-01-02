import { inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BreakpointObserver } from '@angular/cdk/layout';
import { map } from 'rxjs';

export const WIDE_SCREEN = '(min-width: 768px)';

/** Wide screens have a sidebar, phones have bottom tabs. Call where services can be injected. */
export function wideScreen() {
  const breakpoints = inject(BreakpointObserver);
  return toSignal(breakpoints.observe(WIDE_SCREEN).pipe(map(state => state.matches)), {
    initialValue: breakpoints.isMatched(WIDE_SCREEN),
  });
}
