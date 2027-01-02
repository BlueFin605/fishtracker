import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import {
  HttpClientTestingModule,
  HttpTestingController,
} from '@angular/common/http/testing';
import { ShareDialogComponent } from './share-dialog.component';
import { environment } from '../../../environments/environment';

describe('ShareDialogComponent', () => {
  let fixture: ComponentFixture<ShareDialogComponent>;
  let component: ShareDialogComponent;
  let http: HttpTestingController;
  const base = `${environment.apiUrl}/share`;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ShareDialogComponent, FormsModule, HttpClientTestingModule],
      // As the app runs: nothing but the dialog itself says when to draw again.
      providers: [provideZonelessChangeDetection()],
    }).compileComponents();
    fixture = TestBed.createComponent(ShareDialogComponent);
    component = fixture.componentInstance;
    component.availableTrips = [
      { tripId: 't1', startTime: '2026-04-20T00:00:00Z', catchCount: 3 },
      { tripId: 't2', startTime: '2026-04-22T00:00:00Z', catchCount: 2 },
    ];
    fixture.detectChanges();
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('disables submit when no trips selected', () => {
    component.recipientEmail = 'b@x.com';
    expect(component.canSubmit).toBeFalse();
  });

  it('disables submit when email invalid', () => {
    component.selectedTripIds.add('t1');
    component.recipientEmail = 'not-email';
    expect(component.canSubmit).toBeFalse();
  });

  it('enables submit when valid', () => {
    component.selectedTripIds.add('t1');
    component.recipientEmail = 'b@x.com';
    expect(component.canSubmit).toBeTrue();
  });

  it('POSTs with expected payload', () => {
    component.selectedTripIds.add('t1');
    component.recipientEmail = 'b@x.com';
    component.fuzzLocation = true;
    component.expiresInDays = 30;
    component.send();
    const req = http.expectOne(base);
    expect(req.request.body).toEqual({
      tripIds: ['t1'],
      recipientEmail: 'b@x.com',
      fuzzLocation: true,
      expiresInDays: 30,
      message: null,
    });
    req.flush({ shareId: 's1', emailSent: true, thumbnailGenerated: true });
  });

  const sendButton = () =>
    Array.from(fixture.nativeElement.querySelectorAll('footer button') as NodeListOf<HTMLButtonElement>)[1];
  const fillIn = async () => {
    fixture.autoDetectChanges();
    await fixture.whenStable();
    fixture.nativeElement.querySelector('.trip-row input').click();
    const email = fixture.nativeElement.querySelector('#recipient') as HTMLInputElement;
    email.value = 'b@x.com';
    email.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  };

  it('says so when sending fails, and lets the person try again', async () => {
    await fillIn();
    sendButton().click();
    await fixture.whenStable();
    expect(sendButton().textContent).toContain('Sending...');
    http.expectOne(base).flush('', { status: 500, statusText: 'Down' });
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('.error')?.textContent).toContain('HTTP 500');
    expect(sendButton().textContent).toContain('Send share');
    expect(sendButton().disabled).toBeFalse();

    sendButton().click();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('.error')).toBeNull();
    http.expectOne(base).flush({ shareId: 's1', emailSent: true, thumbnailGenerated: true });
  });
});
