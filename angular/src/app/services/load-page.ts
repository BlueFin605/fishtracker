import { InjectionToken } from '@angular/core';

/** Goes to an address with a full page load, so every service starts again. */
export const LOAD_PAGE = new InjectionToken<(url: string) => void>('LOAD_PAGE', {
  providedIn: 'root',
  factory: () => (url: string) => { window.location.href = url; },
});
