import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthenticationService } from './authentication.service';
import { SessionService } from './session.service';

/** What the app's one "Sign out" does. */
@Injectable({ providedIn: 'root' })
export class SignOutService {
  private readonly session = inject(SessionService);
  private readonly auth = inject(AuthenticationService);
  private readonly router = inject(Router);

  signOut(): void {
    if (this.session.isProxy) {
      // Cognito logout is unreachable offline; just leave the proxied user.
      this.session.exitProxy();
      this.router.navigate(['/offline-user'], { queryParams: { exited: 1 } });
      return;
    }
    this.auth.signOut();
  }
}
