/**
 * Everyone is signed in on a local build, so the public pages would never show. Setting this key to '1' in session
 * storage signs you out. It is only in this file, which no other build includes.
 */
const SIGNED_OUT_KEY = 'fishtracker.signedOut';

export const environment = {
  production: false,
  get bypassAuth(): boolean {
    return sessionStorage.getItem(SIGNED_OUT_KEY) !== '1';
  },
  clientId: 'local-dev',
  domain: 'localhost',
  region: 'eu-central-1',
  redirectUri: 'http://localhost:4201',
  logoutRedirectUri: 'http://localhost:4201',
  apiUrl: 'http://localhost:3000/api',
  googleMapiApi: 'GOOGLE_API_KEY',
  buildVersion: 'local-dev',
  buildDate: 'local-dev'
};
