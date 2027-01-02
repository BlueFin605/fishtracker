import { Component, ChangeDetectionStrategy, effect, inject } from '@angular/core';
import { Router } from '@angular/router';
import { MoreItemsComponent } from '../../components/navigation/more-items.component';
import { wideScreen } from '../../components/navigation/wide-screen';

/** The More items on a page of their own, opened from the phone's last tab. */
@Component({
  selector: 'app-more',
  imports: [MoreItemsComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    @if (!wide()) {
      <h1>More</h1>
      <app-more-items layout="page" />
    }
  `,
  styles: `
    :host {
      display: block;
      padding: 12px;
    }
    h1 {
      margin: 0 0 12px;
      color: #1a3a5c;
      font-size: 1.5rem;
      font-weight: 500;
    }
  `,
})
export class MoreComponent {
  protected readonly wide = wideScreen();

  constructor() {
    const router = inject(Router);
    // A wide screen already shows these items in the sidebar, so do not show them twice.
    effect(() => {
      if (this.wide()) void router.navigateByUrl('/settings', { replaceUrl: true });
    });
  }
}
