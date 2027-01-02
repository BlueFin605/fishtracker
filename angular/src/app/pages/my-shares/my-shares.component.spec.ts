import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  HttpClientTestingModule,
  HttpTestingController,
} from '@angular/common/http/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { MySharesPageComponent } from './my-shares.component';
import { environment } from '../../../environments/environment';

describe('MySharesPageComponent', () => {
  let fixture: ComponentFixture<MySharesPageComponent>;
  let http: HttpTestingController;
  const base = `${environment.apiUrl}/share`;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        MySharesPageComponent,
        HttpClientTestingModule,
        RouterTestingModule,
      ],
      // As the app runs: nothing but the page itself says when to draw again.
      providers: [provideZonelessChangeDetection()],
    }).compileComponents();
    fixture = TestBed.createComponent(MySharesPageComponent);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('loads sent tab on init', () => {
    fixture.detectChanges();
    http.expectOne(`${base}?direction=outbox`).flush([]);
  });

  it('switches to received tab', () => {
    fixture.detectChanges();
    http.expectOne(`${base}?direction=outbox`).flush([]);
    fixture.componentInstance.switchTo('received');
    http.expectOne(`${base}?direction=inbox`).flush([]);
  });

  const row = (over: object) => ({
    shareId: 's1', recipientEmail: 'friend@example.com', ownerDisplayName: 'Sam', createdAt: '2026-01-01T00:00:00Z',
    expiresAt: null, revokedAt: null, lastViewedAt: null, tripCount: 1, catchCount: 2, viewCount: 0, ...over,
  });
  const text = async () => {
    await fixture.whenStable();
    return fixture.nativeElement.textContent as string;
  };

  it('replaces Loading with the shares when they arrive', async () => {
    fixture.autoDetectChanges();
    expect(await text()).toContain('Loading...');
    http.expectOne(`${base}?direction=outbox`).flush([row({})]);
    expect(await text()).toContain('friend@example.com');
    expect(await text()).not.toContain('Loading...');
  });

  it('says so when the shares cannot be loaded, and tries again', async () => {
    spyOn(console, 'error');
    fixture.autoDetectChanges();
    http.expectOne(`${base}?direction=outbox`).flush('', { status: 500, statusText: 'Down' });
    expect(await text()).toContain('Could not load your shares');
    expect(await text()).not.toContain('Loading...');
    fixture.nativeElement.querySelector('[data-testid="retry"]').click();
    http.expectOne(`${base}?direction=outbox`).flush([row({})]);
    expect(await text()).toContain('friend@example.com');
    expect(await text()).not.toContain('Could not load');
  });

  it('ignores a reply for the tab that was left', async () => {
    fixture.autoDetectChanges();
    const sent = http.expectOne(`${base}?direction=outbox`);
    fixture.componentInstance.switchTo('received');
    expect(sent.cancelled).toBeTrue();
    http.expectOne(`${base}?direction=inbox`).flush([row({ ownerDisplayName: 'Alex' })]);
    expect(await text()).toContain('Alex');
  });
});
