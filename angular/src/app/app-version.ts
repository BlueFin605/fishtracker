import { environment } from '../environments/environment';

/** "<deploy run number> (<app commit>)", filled in by the deploy workflow. */
export function appVersion(): string {
  const version = environment.buildVersion;
  // A build that did not go through the deploy workflow still holds the placeholder.
  return version && version !== 'BUILD_VERSION' ? version : 'dev';
}
