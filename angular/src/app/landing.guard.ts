import { Injectable } from '@angular/core';
import { CanActivate, Router, UrlTree } from '@angular/router';
import { ConnectivityService } from './services/connectivity.service';
import { LocalUsersRegistry } from './services/local-users-registry.service';
import { SessionService } from './services/session.service';

/**
 * The landing page is for visitors. Signed-in people go straight to their trips, and
 * someone who has used this device before can still carry on offline: the installed app
 * opens at `/`, so this is where they arrive.
 */
@Injectable({ providedIn: 'root' })
export class LandingGuard implements CanActivate {
  constructor(
    private session: SessionService,
    private connectivity: ConnectivityService,
    private registry: LocalUsersRegistry,
    private router: Router,
  ) {}

  canActivate(): boolean | UrlTree | Promise<boolean | UrlTree> {
    if (this.session.signedIn) {
      return this.router.createUrlTree(['/trips']);
    }
    // A new visitor has nothing to open offline, so do not make them wait for the probe.
    return this.registry.list().length === 0 ? true : this.routeKnownUser();
  }

  private async routeKnownUser(): Promise<boolean | UrlTree> {
    return (await this.connectivity.whenProbed()) ? true : this.router.createUrlTree(['/offline-user']);
  }
}
