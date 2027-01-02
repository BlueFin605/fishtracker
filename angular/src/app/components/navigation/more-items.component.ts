import { Component, ChangeDetectionStrategy, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { appVersion } from '../../app-version';
import { SessionService } from '../../services/session.service';
import { SignOutService } from '../../services/sign-out.service';
import { currentPath } from './current-path';
import { MORE_LINKS, currentOf } from './places';

/** The More items, at the foot of the sidebar or listed on the /more page. */
@Component({
  selector: 'app-more-items',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './more-items.component.html',
  styleUrl: './more-items.component.css',
  // Prefixed: a plain "sidebar" would also pick up the styles of the sidebar around it.
  host: { '[class.in-sidebar]': "layout() === 'sidebar'", '[class.on-page]': "layout() === 'page'" },
})
export class MoreItemsComponent {
  readonly layout = input.required<'sidebar' | 'page'>();

  protected readonly session = inject(SessionService);
  private readonly signOutService = inject(SignOutService);
  protected readonly path = currentPath();
  protected readonly links = MORE_LINKS;
  protected readonly currentOf = currentOf;
  protected readonly version = appVersion();

  protected signOut(): void {
    this.signOutService.signOut();
  }
}
