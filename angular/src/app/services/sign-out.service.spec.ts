import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { AuthenticationService } from './authentication.service';
import { SessionService } from './session.service';
import { SignOutService } from './sign-out.service';

describe('SignOutService', () => {
  let isProxy: boolean;
  let signOut: jasmine.Spy;
  let exitProxy: jasmine.Spy;
  let navigate: jasmine.Spy;

  beforeEach(() => {
    isProxy = false;
    signOut = jasmine.createSpy('signOut');
    exitProxy = jasmine.createSpy('exitProxy');
    navigate = jasmine.createSpy('navigate');
    TestBed.configureTestingModule({
      providers: [
        { provide: SessionService, useValue: { get isProxy() { return isProxy; }, exitProxy } },
        { provide: AuthenticationService, useValue: { signOut } },
        { provide: Router, useValue: { navigate } },
      ],
    });
  });

  it('signs out when not standing in for an offline user', () => {
    TestBed.inject(SignOutService).signOut();
    expect(signOut).toHaveBeenCalled();
    expect(exitProxy).not.toHaveBeenCalled();
  });

  it('only leaves the offline user, and goes to the picker, when standing in for one', () => {
    isProxy = true;
    TestBed.inject(SignOutService).signOut();
    expect(exitProxy).toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith(['/offline-user'], { queryParams: { exited: 1 } });
    expect(signOut).not.toHaveBeenCalled();
  });
});
