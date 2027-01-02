import { AfterViewInit, Component, ElementRef, OnInit, ChangeDetectionStrategy, OnDestroy, effect, signal, viewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subscription } from 'rxjs';
import { ConnectivityService } from '../../services/connectivity.service';
import { ActivatedRoute } from '@angular/router';
import { ShareService } from '../../services/share.service';
import { GoogleMapsLoaderService } from '../../google-maps-loader.service';
import { AuthenticationService } from '../../services/authentication.service';
import { FISH_SIZE_COLORS, ShareDetails, FrozenCatchDto } from '../../services/share.types';
import { SizeLegendComponent } from '../../components/size-legend/size-legend.component';
import { ShareWatermarkComponent } from '../../components/share-watermark/share-watermark.component';

/** What a pin shows. Built as text, never as HTML: the species name was written by another person. */
function catchPopup(c: FrozenCatchDto): HTMLElement {
  const box = document.createElement('div');
  box.style.fontSize = '13px';
  const name = document.createElement('strong');
  name.textContent = c.speciesId;
  box.append(name);
  for (const line of [`${c.caughtSize} \u00b7 ${c.caughtLength} cm`, new Date(c.caughtWhen).toLocaleString()]) {
    box.append(document.createElement('br'), line);
  }
  return box;
}

@Component({
  selector: 'app-shared-map',
  standalone: true,
  imports: [CommonModule, SizeLegendComponent, ShareWatermarkComponent],
  templateUrl: './shared-map.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./shared-map.component.css'],
})
export class SharedMapPageComponent implements OnInit, AfterViewInit, OnDestroy {
  private readonly mapEl = viewChild<ElementRef<HTMLDivElement>>('mapEl');

  // Signals, because the app runs without zone.js: a plain field set by a reply would not be drawn.
  readonly share = signal<ShareDetails | null>(null);
  readonly state = signal<'loading' | 'ready' | 'gone' | 'error'>('loading');
  readonly errorMessage = signal('');
  readonly mapsUnavailable = signal(false);
  private readonly mapsLoaded = signal(false);
  viewerEmail = '';
  private sub?: Subscription;

  constructor(
    private route: ActivatedRoute,
    private shareSvc: ShareService,
    private maps: GoogleMapsLoaderService,
    private auth: AuthenticationService,
    private connectivity: ConnectivityService
  ) {
    // Draws once the share, the map code and the place on the page are all there, whichever comes last.
    effect(() => {
      const share = this.share();
      const el = this.mapEl();
      if (share && el && this.mapsLoaded()) this.drawMap(share, el.nativeElement);
    });
  }

  ngOnInit() {
    this.viewerEmail = this.auth.userEmail ?? '';
    const shareId = this.route.snapshot.paramMap.get('shareId')!;
    this.shareSvc.get(shareId).subscribe({
      next: (s) => {
        this.share.set(s);
        this.state.set('ready');
      },
      error: (err) => {
        if (err.status === 410) {
          this.state.set('gone');
          return;
        }
        console.error('Could not load the share', err);
        this.errorMessage.set(`Failed to load share (HTTP ${err.status}).`);
        this.state.set('error');
      },
    });
  }

  ngAfterViewInit() {
    this.sub = this.connectivity.online$.subscribe((online) => {
      if (online && this.mapsUnavailable()) {
        this.mapsUnavailable.set(false);
        void this.loadMaps();
      }
    });
    void this.loadMaps();
  }

  ngOnDestroy() {
    this.sub?.unsubscribe();
  }

  private async loadMaps() {
    try {
      await this.maps.loadScript();
    } catch {
      this.mapsUnavailable.set(true);
      return;
    }
    this.mapsLoaded.set(true);
  }

  private drawMap(share: ShareDetails, el: HTMLDivElement) {
    const allCatches: FrozenCatchDto[] = share.trips.flatMap((t) => t.catches);
    if (allCatches.length === 0) return;

    const bounds = new google.maps.LatLngBounds();
    allCatches.forEach((c) =>
      bounds.extend({
        lat: c.displayLocation.latitude,
        lng: c.displayLocation.longitude,
      })
    );

    const map = new google.maps.Map(el, {
      mapTypeId: 'terrain',
      gestureHandling: 'greedy',
    });
    map.fitBounds(bounds);

    allCatches.forEach((c) => {
      const marker = new google.maps.Marker({
        position: {
          lat: c.displayLocation.latitude,
          lng: c.displayLocation.longitude,
        },
        map,
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          scale: 8,
          fillColor: FISH_SIZE_COLORS[c.caughtSize],
          fillOpacity: 0.9,
          strokeColor: '#000',
          strokeWeight: 1,
        },
      });
      const iw = new google.maps.InfoWindow({ content: catchPopup(c) });
      marker.addListener('click', () => iw.open({ anchor: marker, map }));
    });
  }
}
