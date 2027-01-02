import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SessionService } from '../../services/session.service';
import { currentPath } from './current-path';
import { MoreItemsComponent } from './more-items.component';
import { MAIN_PLACES, MORE_TAB, Place, currentOf } from './places';
import { wideScreen } from './wide-screen';

/** The app's frame: a sidebar on wide screens, bottom tabs on phones, nothing for signed-out people. */
@Component({
  selector: 'app-navigation',
  imports: [RouterLink, MoreItemsComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './navigation.component.html',
  styleUrl: './navigation.component.css',
})
export class NavigationComponent {
  protected readonly session = inject(SessionService);
  protected readonly wide = wideScreen();
  protected readonly path = currentPath();
  protected readonly currentOf = currentOf;
  protected readonly moreTab = MORE_TAB;

  /** During first-time setup the trips only lead back to setup, so they are left out. */
  protected places(): readonly Place[] {
    return this.path() === '/setup' ? MAIN_PLACES.filter(place => place.path !== '/trips') : MAIN_PLACES;
  }
}
