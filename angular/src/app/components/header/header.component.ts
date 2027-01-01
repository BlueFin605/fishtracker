import { Component, Inject, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink, Router, NavigationEnd } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatButtonModule } from '@angular/material/button';
import { CommonModule } from '@angular/common';
import { AuthenticationService } from '../../services/authentication.service';
import { SessionService } from '../../services/session.service';
import { SyncService } from '../../services/offline/sync.service';
import { SyncState } from '../../services/offline/offline.types';
import { environment } from '../../../environments/environment';
import { filter } from 'rxjs/operators';
import { Observable } from 'rxjs';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule,
    RouterLink,
    MatIconModule,
    MatMenuModule,
    MatButtonModule
  ],
  templateUrl: './header.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './header.component.css'
})
export class HeaderComponent {
  currentRoute: string = '';
  syncState$: Observable<SyncState>;
  pendingCount$: Observable<number>;

  constructor(private router: Router, public authService: AuthenticationService, public session: SessionService, private syncService: SyncService) {
    this.syncState$ = this.syncService.syncState$;
    this.pendingCount$ = this.syncService.pendingCount$;

    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe((event: any) => {
      this.currentRoute = event.urlAfterRedirects || event.url;
    });
  }

  get initial(): string {
    const name = this.session.displayName || this.session.displayEmail;
    return name ? name.charAt(0).toUpperCase() : '?';
  }

  /** "<deploy run number> (<app commit>)", filled in by the deploy workflow. */
  get version(): string {
    const version = environment.buildVersion;
    // A build that did not go through the deploy workflow still holds the placeholder.
    return version && version !== 'BUILD_VERSION' ? version : 'dev';
  }

  get showStartTrip(): boolean {
    return !this.currentRoute.startsWith('/setup')
        && !this.currentRoute.startsWith('/newtrip')
        && !this.currentRoute.startsWith('/trip/');
  }

  ngOnInit() {
    // if (this.authService.isAuthenticated()) {
    //   this.authService.getUserAttributes().then(attributes => {
    //     this.userProfile = attributes;
    //   }).catch(error => {
    //     console.error('Error fetching user attributes', error);
    //   });
    // }  
  }


  onPreferences() {
    // Navigate to preferences page or open preferences dialog
    this.router.navigate(['/profile']);    
    // this.router.navigate(['/preferences']);
  }

  onSettings() {
    this.router.navigate(['/settings']);
  }

  onFaq() {
    this.router.navigate(['/faq']);
  }

  onDebug() {
    // Navigate to preferences page or open preferences dialog
    this.router.navigate(['/debug']);    
    // this.router.navigate(['/preferences']);
  }
  onLogout() {
    if (this.session.isProxy) {
      // Cognito logout is unreachable offline; just leave the proxied user.
      this.session.exitProxy();
      this.router.navigate(['/offline-user'], { queryParams: { exited: 1 } });
      return;
    }
    this.authService.signOut();
    console.log('Logout clicked');
  }

}
