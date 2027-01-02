import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { SessionService } from '../../services/session.service';
import { FAQ } from './faq-entries';
import { FaqComponent } from './faq.component';

describe('FaqComponent', () => {
  let signedIn: boolean;
  let scrolledTo: string[];

  beforeEach(() => {
    signedIn = false;
    scrolledTo = [];
    spyOn(Element.prototype, 'scrollIntoView').and.callFake(function (this: Element) {
      scrolledTo.push(this.id || this.tagName);
    });
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'faq', component: FaqComponent }]),
        { provide: SessionService, useValue: { get signedIn() { return signedIn; } } },
      ],
    });
  });

  async function open(url: string): Promise<HTMLElement> {
    const harness = await RouterTestingHarness.create(url);
    await harness.fixture.whenStable();
    return harness.routeNativeElement!;
  }
  const openIds = (page: HTMLElement) => Array.from(page.querySelectorAll('details[open]')).map(d => d.id);
  const link = (page: HTMLElement, id: string) => page.querySelector(`[data-testid="${id}"]`);

  it('shows every question, closed, from the top', async () => {
    const page = await open('/faq');
    const shown = Array.from(page.querySelectorAll('summary')).map(s => s.textContent);
    expect(shown).toEqual(FAQ.map(entry => entry.question));
    expect(openIds(page)).toEqual([]);
    expect(scrolledTo).toEqual(['HTML']);
  });

  it('opens the question named in the address, and goes to it', async () => {
    const page = await open('/faq#exact-spots');
    expect(openIds(page)).toEqual(['exact-spots']);
    expect(scrolledTo).toEqual(['exact-spots']);
  });

  it('shows every question, closed, when the address names one that is not there', async () => {
    const page = await open('/faq#gone');
    expect(page.querySelectorAll('details').length).toBe(FAQ.length);
    expect(openIds(page)).toEqual([]);
  });

  it('gives visitors a way to the landing page and to sign in', async () => {
    const page = await open('/faq');
    expect(link(page, 'faq-home')?.getAttribute('href')).toBe('/');
    expect(link(page, 'faq-sign-in')?.getAttribute('href')).toBe('/login');
  });

  it('leaves those links out for signed-in people, who have their own navigation', async () => {
    signedIn = true;
    const page = await open('/faq');
    expect(link(page, 'faq-home')).toBeNull();
    expect(link(page, 'faq-sign-in')).toBeNull();
  });

  it('has a different id for each question', () => {
    expect(new Set(FAQ.map(entry => entry.id)).size).toBe(FAQ.length);
  });
});
