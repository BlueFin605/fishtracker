import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { AuthenticationService } from '../../services/authentication.service';
import { SessionService } from '../../services/session.service';
import { SyncService } from '../../services/offline/sync.service';

/** Says when changes are still on their way to the server. Shown on every signed-in page. */
@Component({
  selector: 'app-sync-status',
  imports: [AsyncPipe],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    @if (session.signedIn) {
      <div class="sync-status" role="status">
        @switch (syncState$ | async) {
          @case ('syncing') {
            <span class="line"><i class="fas fa-sync fa-spin" aria-hidden="true"></i> Syncing...</span>
          }
          @case ('authExpired') {
            <button type="button" class="line" (click)="auth.signIn()">
              <i class="fas fa-exclamation-triangle" aria-hidden="true"></i> Sign in again to sync
            </button>
          }
          @default {
            <!-- Offline the state stays idle, so go by the count. -->
            @if (pendingCount$ | async; as waiting) {
              <span class="line"><i class="fas fa-cloud-upload-alt" aria-hidden="true"></i> {{ waiting }} waiting to sync</span>
            }
          }
        }
      </div>
    }
  `,
  styles: `
    :host {
      position: sticky;
      top: 0;
      z-index: 100;
      display: block;
    }
    .sync-status {
      margin: 0;
      background: #1a3a5c;
      color: #fff;
      text-align: center;
      font-size: 0.9rem;
    }
    .line {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 6px 12px;
    }
    button.line {
      min-height: 48px;
      background: none;
      color: #ffcc80;
      text-decoration: underline;
    }
  `,
})
export class SyncStatusComponent {
  protected readonly session = inject(SessionService);
  protected readonly auth = inject(AuthenticationService);
  private readonly sync = inject(SyncService);
  protected readonly syncState$ = this.sync.syncState$;
  protected readonly pendingCount$ = this.sync.pendingCount$;
}
