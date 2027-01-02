import { routes } from './app.routes';
import { AuthGuard } from './auth.guard';
import { LandingGuard } from './landing.guard';
import { SetupGuard } from './setup.guard';
import { OfflineUserGuard } from './offline-user.guard';

describe('app routes', () => {
  const find = (path: string) => routes.find(r => r.path === path)!;

  it('/profile redirects to Settings', () => {
    expect(find('profile').redirectTo).toBe('settings');
    expect(find('profile').component).toBeUndefined();
  });

  it('/settings opens offline', () => {
    expect(find('settings').canActivate).toEqual([AuthGuard]);
  });

  it('/more needs a session', () => {
    expect(find('more').canActivate).toEqual([AuthGuard]);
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
