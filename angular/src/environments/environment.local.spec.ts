import { environment as production } from './environment';
import { environment as local } from './environment.local';

describe('the signed-out switch', () => {
  const key = 'fishtracker.signedOut';
  afterEach(() => sessionStorage.removeItem(key));

  it('signs everyone in on a local build until it is set', () => {
    expect(local.bypassAuth).toBeTrue();
    sessionStorage.setItem(key, '1');
    expect(local.bypassAuth).toBeFalse();
  });

  it('never turns sign-in off in the real app', () => {
    expect(production.bypassAuth).toBeFalse();
    sessionStorage.setItem(key, '0');
    expect(production.bypassAuth).toBeFalse();
  });
});
