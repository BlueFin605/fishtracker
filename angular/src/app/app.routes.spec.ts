import { routes } from './app.routes';
import { AuthGuard } from './auth.guard';
import { LandingGuard } from './landing.guard';
import { SetupGuard } from './setup.guard';
import { OnlineOnlyGuard } from './online-only.guard';
import { OfflineUserGuard } from './offline-user.guard';

describe('app routes', () => {
  const find = (path: string) => routes.find(r => r.path === path)!;

  it('/profile is online-only', () => {
    expect(find('profile').canActivate).toContain(OnlineOnlyGuard);
  });

  it('/offline-user is guarded so it is only reachable when signed out', () => {
    expect(find('offline-user').canActivate).toContain(OfflineUserGuard);
  });

  it('/ is the landing page, which only visitors see', () => {
    expect(find('').canActivate).toEqual([LandingGuard]);
    expect(find('').redirectTo).toBeUndefined();
  });

  it('/faq is open to everyone', () => {
    expect(find('faq').canActivate ?? []).not.toContain(AuthGuard);
    expect(find('faq').canActivate ?? []).not.toContain(SetupGuard);
  });
});
