import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BehaviorSubject } from 'rxjs';

import { AuthenticationService } from '../../services/authentication.service';
import { SessionService } from '../../services/session.service';
import { SyncService } from '../../services/offline/sync.service';
import { SyncState } from '../../services/offline/offline.types';
import { SyncStatusComponent } from './sync-status.component';

describe('SyncStatusComponent', () => {
  let signedIn: boolean;
  let state: BehaviorSubject<SyncState>;
  let signIn: jasmine.Spy;
  let pending: BehaviorSubject<number>;
  let fixture: ComponentFixture<SyncStatusComponent>;

  beforeEach(() => {
    signedIn = true;
    state = new BehaviorSubject<SyncState>('idle');
    signIn = jasmine.createSpy('signIn');
    pending = new BehaviorSubject(3);
    TestBed.configureTestingModule({
      providers: [
        { provide: SessionService, useValue: { get signedIn() { return signedIn; } } },
        { provide: AuthenticationService, useValue: { signIn } },
        { provide: SyncService, useValue: { syncState$: state, pendingCount$: pending } },
      ],
    });
  });

  function render(next: SyncState): HTMLElement {
    state.next(next);
    fixture = TestBed.createComponent(SyncStatusComponent);
    fixture.detectChanges();
    return fixture.nativeElement;
  }

  it('says nothing when all is sent', () => {
    pending.next(0);
    expect(render('idle').textContent!.trim()).toBe('');
  });

  it('says how many are waiting while offline, when the state stays idle', () => {
    expect(render('idle').textContent).toContain('3 waiting to sync');
  });

  it('says when it is syncing', () => {
    expect(render('syncing').textContent).toContain('Syncing');
  });

  it('says how many are waiting', () => {
    expect(render('pending').textContent).toContain('3 waiting to sync');
  });

  it('asks for a new sign-in when it has expired', () => {
    render('authExpired').querySelector('button')!.click();
    expect(signIn).toHaveBeenCalled();
  });

  it('shows nothing to signed-out people', () => {
    signedIn = false;
    expect(render('pending').querySelector('[role="status"]')).toBeNull();
  });
});
