import { Component, input } from '@angular/core';
import type { FaqEntry } from './faq-entries';

/** Questions that open to show their answers. */
@Component({
  selector: 'app-faq-list',
  template: `
    @for (entry of entries(); track entry.id) {
      <details [id]="entry.id" [open]="entry.id === openId()" data-testid="faq-entry">
        <summary>{{ entry.question }}</summary>
        <p>{{ entry.answer }}</p>
      </details>
    }
  `,
  styles: `
    details {
      margin-bottom: 8px;
      padding: 0 16px;
      border-radius: 8px;
      background: #fff;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12);
      /* Clear of the sync status at the top when an address opens a question. */
      scroll-margin-top: 48px;
    }
    summary {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      min-height: 48px;
      padding: 4px 0;
      list-style: none;
      color: #1a3a5c;
      font-weight: 500;
      cursor: pointer;
    }
    summary::-webkit-details-marker {
      display: none;
    }
    summary::after {
      content: '';
      flex: none;
      width: 8px;
      height: 8px;
      margin-right: 4px;
      border: solid currentColor;
      border-width: 0 2px 2px 0;
      transform: rotate(45deg);
    }
    details[open] > summary::after {
      transform: rotate(-135deg);
    }
    p {
      margin: 0;
      padding-bottom: 16px;
      line-height: 1.5;
    }
  `,
})
export class FaqListComponent {
  readonly entries = input.required<readonly FaqEntry[]>();
  /** The question that starts open. */
  readonly openId = input<string | null>(null);
}
