import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { BreakpointObserver } from '@angular/cdk/layout';
import { of } from 'rxjs';

import { environment } from '../../../environments/environment';
import { SessionService } from '../../services/session.service';
import { SignOutService } from '../../services/sign-out.service';
import { NavigationComponent } from './navigation.component';

@Component({ template: '' })
class Page {}

describe('NavigationComponent', () => {
  let signedIn: boolean;
  let wide: boolean;
  let signOut: jasmine.Spy;
  let fixture: ComponentFixture<NavigationComponent>;
  const originalVersion = environment.buildVersion;

  beforeEach(() => {
    signedIn = true;
    wide = true;
    signOut = jasmine.createSpy('signOut');
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: '**', component: Page }]),
        { provide: SessionService, useValue: { get signedIn() { return signedIn; }, displayEmail: 'test.user@example.com' } },
        { provide: SignOutService, useValue: { signOut } },
        { provide: BreakpointObserver, useValue: { isMatched: () => wide, observe: () => of({ matches: wide }) } },
      ],
    });
  });

  afterEach(() => environment.buildVersion = originalVersion);

  async function at(url: string): Promise<HTMLElement> {
    await TestBed.inject(Router).navigateByUrl(url);
    fixture = TestBed.createComponent(NavigationComponent);
    fixture.detectChanges();
    return fixture.nativeElement;
  }

  const ids = (page: HTMLElement) =>
    Array.from(page.querySelectorAll('a[data-testid], button[data-testid]')).map(e => e.getAttribute('data-testid'));
  const find = (page: HTMLElement, id: string) => page.querySelector<HTMLElement>(`[data-testid="${id}"]`)!;
  const current = (page: HTMLElement) => Array.from(page.querySelectorAll('[aria-current]')).map(e => e.getAttribute('data-testid'));

  it('has the places, then Settings, FAQ and Sign out, in a wide sidebar', async () => {
    environment.buildVersion = '42 (abc1234)';
    const page = await at('/trips');
    expect(ids(page)).toEqual(['nav-trips', 'nav-shares', 'nav-settings', 'nav-faq', 'sign-out']);
    expect(find(page, 'nav-email').textContent).toContain('test.user@example.com');
    expect(find(page, 'nav-version').textContent).toBe('Version 42 (abc1234)');
  });

  it('shows dev when the build did not set a version', async () => {
    environment.buildVersion = 'BUILD_VERSION';
    expect(find(await at('/trips'), 'nav-version').textContent).toBe('Version dev');
  });

  it('has the places and More as tabs on a phone', async () => {
    wide = false;
    expect(ids(await at('/trips'))).toEqual(['nav-trips', 'nav-shares', 'nav-more']);
  });

  for (const url of ['/trips', '/trip/abc', '/newtrip']) {
    it(`marks Trips on ${url}`, async () => {
      wide = false;
      expect(current(await at(url))).toEqual(['nav-trips']);
    });
  }

  for (const url of ['/more', '/settings', '/faq#sharing', '/debug']) {
    it(`marks More on ${url} on a phone`, async () => {
      wide = false;
      expect(current(await at(url))).toEqual(['nav-more']);
    });
  }

  it('marks the page itself as the current page', async () => {
    expect(find(await at('/settings'), 'nav-settings').getAttribute('aria-current')).toBe('page');
  });

  it('leaves out Trips during first-time setup, and keeps Sign out', async () => {
    expect(ids(await at('/setup'))).toEqual(['nav-shares', 'nav-settings', 'nav-faq', 'sign-out']);
  });

  it('leaves out the Trips tab during first-time setup on a phone', async () => {
    wide = false;
    expect(ids(await at('/setup'))).toEqual(['nav-shares', 'nav-more']);
  });

  it('shows nothing to signed-out people', async () => {
    signedIn = false;
    expect((await at('/faq')).querySelector('nav')).toBeNull();
  });

  it('signs out from Sign out', async () => {
    find(await at('/trips'), 'sign-out').click();
    expect(signOut).toHaveBeenCalled();
  });
});
