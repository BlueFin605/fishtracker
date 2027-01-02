import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  HttpClientTestingModule,
  HttpTestingController,
} from '@angular/common/http/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { SharedMapPageComponent } from './shared-map.component';
import { GoogleMapsLoaderService } from '../../google-maps-loader.service';
import { AuthenticationService } from '../../services/authentication.service';
import { environment } from '../../../environments/environment';
import { ConnectivityService } from '../../services/connectivity.service';
import { of } from 'rxjs';

describe('SharedMapPageComponent', () => {
  let fixture: ComponentFixture<SharedMapPageComponent>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SharedMapPageComponent, HttpClientTestingModule],
      providers: [
        // As the app runs: nothing but the page itself says when to draw again.
        provideZonelessChangeDetection(),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { paramMap: convertToParamMap({ shareId: 's1' }) },
          },
        },
        {
          provide: GoogleMapsLoaderService,
          useValue: { loadScript: () => Promise.resolve() },
        },
        {
          provide: ConnectivityService,
          useValue: { online$: of(true), isOnline: () => true },
        },
        {
          provide: AuthenticationService,
          useValue: { userEmail: 'me@x.com' },
        },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(SharedMapPageComponent);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('renders "no longer available" on 410', () => {
    fixture.detectChanges();
    const req = http.expectOne(`${environment.apiUrl}/share/s1`);
    req.flush('', { status: 410, statusText: 'Gone' });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('no longer available');
  });

  it('shows the offline placeholder when the maps script cannot load', async () => {
    const loader = TestBed.inject(GoogleMapsLoaderService) as any;
    loader.loadScript = () => Promise.reject(new Error('offline'));
    fixture.detectChanges();
    http.expectOne(`${environment.apiUrl}/share/s1`).flush({
      shareId: 's1', ownerDisplayName: 'Bob', createdAt: '2026-01-01T00:00:00Z', fuzzLocation: false, trips: [],
    });
    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.map-offline')?.textContent).toContain('map unavailable');
  });

  const share = {
    shareId: 's1', ownerDisplayName: 'Bob', createdAt: '2026-01-01T00:00:00Z', fuzzLocation: false,
    trips: [{ startTime: '2026-01-01T00:00:00Z', catches: [{
      speciesId: 'Snapper', caughtSize: 'Medium', caughtLength: 40, caughtWhen: '2026-01-01T01:00:00Z',
      displayLocation: { latitude: -36, longitude: 174 },
    }] }],
  };
  const text = async () => {
    await fixture.whenStable();
    return fixture.nativeElement.textContent as string;
  };

  it('replaces Loading with the share, and draws the map even when the map code was ready first', async () => {
    const before = (window as any).google;
    const makeMap = jasmine.createSpy('Map');
    const popups: any[] = [];
    (window as any).google = { maps: {
      LatLngBounds: class { extend() {} },
      Map: class { constructor(el: HTMLElement) { makeMap(el); } fitBounds() {} },
      Marker: class { addListener() {} },
      InfoWindow: class { constructor(options: any) { popups.push(options.content); } },
      SymbolPath: { CIRCLE: 0 },
    } };
    try {
      fixture.autoDetectChanges();
      expect(await text()).toContain('Loading...');
      share.trips[0].catches[0].speciesId = '<img src=x>';
      http.expectOne(`${environment.apiUrl}/share/s1`).flush(share);
      expect(await text()).toContain('Shared by Bob');
      expect(await text()).not.toContain('Loading...');
      expect(makeMap).toHaveBeenCalledOnceWith(fixture.nativeElement.querySelector('.map'));
      // The name is someone else's text, so it is shown as text and never as HTML.
      expect(popups[0].textContent).toContain('<img src=x>');
      expect(popups[0].querySelector('img')).toBeNull();
    } finally {
      (window as any).google = before;
    }
  });

  it('says why a share could not be loaded', async () => {
    fixture.autoDetectChanges();
    http.expectOne(`${environment.apiUrl}/share/s1`).flush('', { status: 500, statusText: 'Down' });
    expect(await text()).toContain('HTTP 500');
    expect(await text()).not.toContain('Loading...');
  });
});
