import { inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter, map, startWith } from 'rxjs';

/** The address being shown, without its query or fragment. Call where services can be injected. */
export function currentPath() {
  const router = inject(Router);
  return toSignal(
    router.events.pipe(
      filter(event => event instanceof NavigationEnd),
      startWith(null),
      map(() => router.url.split(/[?#]/)[0]),
    ),
    { requireSync: true },
  );
}
