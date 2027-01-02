import { Component, DOCUMENT, afterRenderEffect, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { SessionService } from '../../services/session.service';
import { FAQ } from './faq-entries';
import { FaqListComponent } from './faq-list.component';

/** Every question, for anyone, signed in or not. An address such as /faq#sharing opens that one. */
@Component({
  selector: 'app-faq',
  imports: [RouterLink, FaqListComponent],
  template: `
    <!-- Signed-in people have the app's navigation instead. -->
    @if (!session.signedIn) {
      <nav aria-label="Main">
        <a routerLink="/" data-testid="faq-home">About FishTracker</a>
        <a routerLink="/login" data-testid="faq-sign-in">Sign in</a>
      </nav>
    }
    <h1>Questions and answers</h1>
    <app-faq-list [entries]="entries" [openId]="fragment()" />
  `,
  styles: `
    :host {
      display: block;
      box-sizing: border-box;
      max-width: 720px;
      margin: 0 auto;
      padding: 16px;
    }
    nav {
      display: flex;
      justify-content: space-between;
      margin-bottom: 16px;
    }
    nav a {
      display: inline-flex;
      align-items: center;
      min-height: 44px;
      color: #1a3a5c;
      font-weight: 500;
    }
    :host h1 {
      margin: 0 0 16px;
      color: #1a3a5c;
      font-size: 1.5rem;
      font-weight: 500;
      line-height: 1.3;
    }
  `,
})
export class FaqComponent {
  protected readonly session = inject(SessionService);
  protected readonly entries = FAQ;
  protected readonly fragment = toSignal(inject(ActivatedRoute).fragment, { initialValue: null });

  constructor() {
    const document = inject(DOCUMENT);
    // The router keeps the last page's scroll position, which could be the foot of the landing page.
    afterRenderEffect(() => {
      const id = this.fragment();
      const asked = id === null ? null : document.getElementById(id);
      (asked ?? document.documentElement).scrollIntoView();
    });
  }
}
