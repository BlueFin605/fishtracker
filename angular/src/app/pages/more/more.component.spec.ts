import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { BreakpointObserver } from '@angular/cdk/layout';
import { of } from 'rxjs';

import { SessionService } from '../../services/session.service';
import { SignOutService } from '../../services/sign-out.service';
import { MoreComponent } from './more.component';

describe('MoreComponent', () => {
  let wide: boolean;

  beforeEach(() => {
    wide = false;
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: SessionService, useValue: { displayEmail: 'test.user@example.com' } },
        { provide: SignOutService, useValue: {} },
        { provide: BreakpointObserver, useValue: { isMatched: () => wide, observe: () => of({ matches: wide }) } },
      ],
    });
  });

  function render(): HTMLElement {
    const fixture = TestBed.createComponent(MoreComponent);
    fixture.detectChanges();
    return fixture.nativeElement;
  }

  it('lists Settings, FAQ, Sign out, then the email and version', () => {
    const page = render();
    const ids = Array.from(page.querySelectorAll('[data-testid]')).map(e => e.getAttribute('data-testid'));
    expect(ids).toEqual(['nav-settings', 'nav-faq', 'sign-out', 'nav-email', 'nav-version']);
    expect(page.textContent).toContain('Sign out');
    expect(page.querySelector('[data-testid="nav-version"]')!.textContent).toMatch(/^Version \S/);
  });

  it('goes to Settings on a wide screen, where the sidebar has these items', () => {
    wide = true;
    const navigate = spyOn(TestBed.inject(Router), 'navigateByUrl').and.resolveTo(true);
    const page = render();
    expect(page.querySelector('[data-testid]')).toBeNull();
    expect(navigate).toHaveBeenCalledWith('/settings', { replaceUrl: true });
  });
});
