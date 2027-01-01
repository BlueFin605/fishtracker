import { TestBed } from '@angular/core/testing';
import { Router, UrlTree, provideRouter } from '@angular/router';

import { LandingGuard } from './landing.guard';
import { ConnectivityService } from './services/connectivity.service';
import { KnownUser, LocalUsersRegistry } from './services/local-users-registry.service';
import { SessionService } from './services/session.service';

describe('LandingGuard', () => {
  let signedIn: boolean;
  let online: boolean;
  let users: KnownUser[];
  let whenProbed: jasmine.Spy;

  beforeEach(() => {
    signedIn = false;
    online = true;
    users = [];
    whenProbed = jasmine.createSpy('whenProbed').and.callFake(() => Promise.resolve(online));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: SessionService, useValue: { get signedIn() { return signedIn; } } },
        { provide: ConnectivityService, useValue: { whenProbed } },
        { provide: LocalUsersRegistry, useValue: { list: () => users } },
      ],
    });
  });

  const run = () => TestBed.inject(LandingGuard).canActivate();
  const url = (result: unknown) => TestBed.inject(Router).serializeUrl(result as UrlTree);

  it('sends signed-in people to their trips', async () => {
    signedIn = true;
    expect(url(await run())).toBe('/trips');
  });

  it('shows the page to a new visitor without waiting for the connection check', () => {
    expect(run()).toBeTrue();
    expect(whenProbed).not.toHaveBeenCalled();
  });

  it('shows the page to someone who has signed out, when online', async () => {
    users = [{ sub: 'a', name: 'Sam', email: '' }];
    expect(await run()).toBeTrue();
  });

  it('lets someone known on this device carry on offline', async () => {
    users = [{ sub: 'a', name: 'Sam', email: '' }];
    online = false;
    expect(url(await run())).toBe('/offline-user');
  });
});
