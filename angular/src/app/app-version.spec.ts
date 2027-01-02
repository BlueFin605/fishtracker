import { environment } from '../environments/environment';
import { appVersion } from './app-version';

describe('appVersion', () => {
  const original = environment.buildVersion;
  afterEach(() => environment.buildVersion = original);

  it('is what the deploy workflow wrote', () => {
    environment.buildVersion = '42 (abc1234)';
    expect(appVersion()).toBe('42 (abc1234)');
  });

  for (const unset of ['BUILD_VERSION', '']) {
    it(`is dev when the build left "${unset}"`, () => {
      environment.buildVersion = unset;
      expect(appVersion()).toBe('dev');
    });
  }
});
