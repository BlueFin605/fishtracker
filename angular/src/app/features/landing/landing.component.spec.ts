import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { FAQ } from '../faq/faq-entries';
import { LandingComponent } from './landing.component';

describe('LandingComponent', () => {
  let fixture: ComponentFixture<LandingComponent>;
  let page: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [LandingComponent], providers: [provideRouter([])] });
    fixture = TestBed.createComponent(LandingComponent);
    page = fixture.nativeElement;
  });

  const all = (id: string) => Array.from(page.querySelectorAll(`[data-testid="${id}"]`));

  it('says what the app does, how it works, who sees what and whose maps it uses', () => {
    fixture.detectChanges();
    expect(all('landing-feature').length).toBe(5);
    expect(all('landing-step').length).toBe(3);
    expect(all('landing-privacy')[0].textContent).toContain('only if you share it');
    expect(all('landing-credit')[0].textContent).toContain('Google Maps');
  });

  it('answers the main questions and leads to the rest', () => {
    fixture.detectChanges();
    const shown = all('faq-entry').map(entry => entry.id);
    expect(shown).toEqual(FAQ.filter(entry => entry.onLanding).map(entry => entry.id));
    expect(shown.length).toBeLessThan(FAQ.length);
    expect(all('landing-faq')[0].getAttribute('href')).toBe('/faq');
  });

  it('leads to sign-in from the top and the bottom', () => {
    fixture.detectChanges();
    expect(all('landing-sign-in')[0].getAttribute('href')).toBe('/login');
    expect(all('landing-sign-in-again')[0].getAttribute('href')).toBe('/login');
  });

  it('shows the app beside the pitch and with every feature', () => {
    fixture.detectChanges();
    const shots = Array.from(page.querySelectorAll<HTMLImageElement>('img.shot'));
    expect(shots.length).toBe(6);
    expect(new Set(shots.map(img => img.getAttribute('src'))).size).toBe(6);
    expect(shots.filter(img => img.getAttribute('loading') !== 'lazy').length).toBe(1);
  });

  it('shows no empty picture where there is no screenshot', () => {
    fixture.componentInstance.heroShot = undefined;
    fixture.componentInstance.features = [{ title: 'Log', text: 'Text' }];
    fixture.detectChanges();
    expect(page.querySelectorAll('img.shot').length).toBe(0);
    expect(page.querySelector('.logo')).toBeTruthy();
  });

  it('shows screenshots, described and sized, where they are set', () => {
    const shot = { file: 'x.png', width: 750, height: 1280, alt: 'A trip' };
    fixture.componentInstance.heroShot = shot;
    fixture.componentInstance.features = [{ title: 'Log', text: 'Text', shot }, { title: 'Map', text: 'Text' }];
    fixture.detectChanges();
    const shots = Array.from(page.querySelectorAll<HTMLImageElement>('img.shot'));
    expect(shots.length).toBe(2);
    for (const img of shots) {
      expect(img.getAttribute('src')).toBe('screens/x.png');
      expect(img.alt).toBe('A trip');
      expect(img.getAttribute('width')).toBe('750');
    }
    expect(page.querySelector('.logo')).toBeNull();
  });
});
