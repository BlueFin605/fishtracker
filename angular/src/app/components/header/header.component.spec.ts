import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { BehaviorSubject } from 'rxjs';

import { HeaderComponent } from './header.component';
import { AuthenticationService } from '../../services/authentication.service';
import { SessionService } from '../../services/session.service';
import { SyncService } from '../../services/offline/sync.service';
import { SyncState } from '../../services/offline/offline.types';
import { environment } from '../../../environments/environment';

describe('HeaderComponent', () => {
  let fixture: ComponentFixture<HeaderComponent>;
  let signedIn: boolean;
  let syncState: BehaviorSubject<SyncState>;
  let signIn: jasmine.Spy;
  let signOut: jasmine.Spy;
  let exitProxy: jasmine.Spy;
  let isProxy: boolean;

  beforeEach(async () => {
    signedIn = true;
    signIn = jasmine.createSpy('signIn');
    signOut = jasmine.createSpy('signOut');
    exitProxy = jasmine.createSpy('exitProxy');
    isProxy = false;
    syncState = new BehaviorSubject<SyncState>('idle' as SyncState);
    await TestBed.configureTestingModule({
      imports: [HeaderComponent, NoopAnimationsModule],
      providers: [
        provideRouter([]),
        { provide: SessionService, useValue: { get signedIn() { return signedIn; }, get isProxy() { return isProxy; }, displayName: 'Test User', displayEmail: 'test.user@example.com', exitProxy } },
        {
          provide: AuthenticationService,
          useValue: {
            isAuthenticated: () => false, // expired id token
            userDisplayName: 'Test User', userEmail: 'test.user@example.com',
            signIn, signOut,
          },
        },
        { provide: SyncService, useValue: { syncState$: syncState, pendingCount$: new BehaviorSubject(0) } },
      ]
    }).compileComponents();
    fixture = TestBed.createComponent(HeaderComponent);
  });

  it('renders the avatar when the session is signed in despite an expired id token', () => {
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.avatar-button')).toBeTruthy();
  });

  it('renders nothing when signed out', () => {
    signedIn = false;
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.avatar-button')).toBeNull();
  });

  it('shows a sign-in button on authExpired that calls signIn', () => {
    syncState.next('authExpired' as SyncState);
    fixture.detectChanges();
    const btn: HTMLButtonElement = fixture.nativeElement.querySelector('button.sync-auth-warning');
    expect(btn).toBeTruthy();
    expect(btn.title).toBe('Sign in again to sync');
    btn.click();
    expect(signIn).toHaveBeenCalled();
  });

  describe('account menu', () => {
    const originalVersion = environment.buildVersion;
    afterEach(() => environment.buildVersion = originalVersion);

    /** Opens the menu and returns the panel's entries, top to bottom. */
    function openMenu(): HTMLElement[] {
      fixture.detectChanges();
      fixture.nativeElement.querySelector('.avatar-button').click();
      fixture.detectChanges();
      return Array.from(document.querySelector('.mat-mdc-menu-content')!.children) as HTMLElement[];
    }

    const text = (el: HTMLElement) => el.textContent!.trim();

    it('lists who is signed in, Preferences, Settings, FAQ, Debug, Sign out and the version', () => {
      environment.buildVersion = '42 (abc1234)';
      const entries = openMenu();
      expect(entries[0].textContent).toContain('Test User');
      expect(entries[0].textContent).toContain('test.user@example.com');
      expect(entries.slice(1).map(text)).toEqual(['Preferences', 'Settings', 'FAQ', 'Debug', 'Sign out', '42 (abc1234)']);
    });

    it('opens the questions from the FAQ item', () => {
      const navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
      openMenu().find(el => text(el) === 'FAQ')!.click();
      expect(navigate).toHaveBeenCalledWith(['/faq']);
    });

    it('signs out from the Sign out item', () => {
      openMenu().find(el => text(el) === 'Sign out')!.click();
      expect(signOut).toHaveBeenCalled();
    });

    it('shows dev when the build did not set a version', () => {
      environment.buildVersion = 'BUILD_VERSION';
      expect(text(openMenu().pop()!)).toBe('dev');
    });
  });

  it('log out signs out normally when not in proxy mode', () => {
    fixture.detectChanges();
    fixture.componentInstance.onLogout();
    expect(signOut).toHaveBeenCalled();
    expect(exitProxy).not.toHaveBeenCalled();
  });

  it('log out in proxy mode exits proxy and goes to the picker without signOut', () => {
    isProxy = true;
    const navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    fixture.detectChanges();
    fixture.componentInstance.onLogout();
    expect(exitProxy).toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith(['/offline-user'], { queryParams: { exited: 1 } });
    expect(signOut).not.toHaveBeenCalled();
  });
});
