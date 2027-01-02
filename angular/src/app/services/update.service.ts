import { Injectable, InjectionToken, NgZone, computed, inject, signal } from '@angular/core';
import { SwUpdate, VersionReadyEvent } from '@angular/service-worker';
import { filter } from 'rxjs';

export const RELOAD_PAGE = new InjectionToken<() => void>('RELOAD_PAGE', {
  providedIn: 'root',
  factory: () => () => document.location.reload(),
});

const CHECK_INTERVAL_MS = 4 * 60 * 60 * 1000;

/**
 * Knows when a newer version is waiting. It never reloads on its own, because unsaved work would be lost: the
 * update bar offers it and the person chooses.
 */
@Injectable({ providedIn: 'root' })
export class UpdateService {
  private sw = inject(SwUpdate);
  private reload = inject(RELOAD_PAGE);
  private ngZone = inject(NgZone);
  private started = false;
  private readonly ready = signal(false);
  private readonly postponed = signal(false);
  private readyHash: string | undefined;

  /** The person should be asked now: an update is waiting and they have not said later. */
  readonly offered = computed(() => this.ready() && !this.postponed());

  /** True once a VERSION_READY has fired (an update is downloaded and waiting to be applied). */
  get updateReady(): boolean { return this.ready(); }

  start(): void {
    if (this.started || !this.sw.isEnabled) return;
    this.started = true;
    this.sw.versionUpdates
      .pipe(filter((e): e is VersionReadyEvent => e.type === 'VERSION_READY'))
      .subscribe(event => {
        const hash = event.latestVersion?.hash;
        // Later holds for the version it was said about, not for the next one.
        if (!hash || hash !== this.readyHash) this.postponed.set(false);
        this.readyHash = hash;
        this.ready.set(true);
      });
    // Timers/listeners run outside the zone so they never keep the app "unstable"
    // (which would delay service worker registration via registerWhenStable).
    this.ngZone.runOutsideAngular(() => {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') void this.checkNow();
      });
      setInterval(() => void this.checkNow(), CHECK_INTERVAL_MS);
    });
  }

  async checkNow(): Promise<boolean> {
    if (!this.sw.isEnabled) return false;
    // After Later, keep looking: there may be an even newer one to offer.
    if (this.offered()) return true;
    try {
      const found = await this.sw.checkForUpdate();
      return this.ready() || found;
    } catch {
      return this.ready();
    }
  }

  /** Offers the waiting update again. */
  showPrompt(): void {
    this.postponed.set(false);
  }

  /** Stays quiet until another version comes out. Check for updates in Settings still offers this one. */
  later(): void {
    this.postponed.set(true);
  }

  async update(): Promise<void> {
    try {
      await this.sw.activateUpdate();
    } catch (error) {
      console.warn('Could not switch to the new version directly', error); // Reloading picks it up anyway.
    }
    this.reload();
  }
}
