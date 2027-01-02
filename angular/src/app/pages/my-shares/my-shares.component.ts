import { Component, OnDestroy, OnInit, ChangeDetectionStrategy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { ShareService } from '../../services/share.service';
import { ShareSummary } from '../../services/share.types';

@Component({
  selector: 'app-my-shares',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './my-shares.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./my-shares.component.css'],
})
export class MySharesPageComponent implements OnInit, OnDestroy {
  // Signals, because the app runs without zone.js: a plain field set by a reply would not be drawn.
  readonly tab = signal<'sent' | 'received'>('sent');
  readonly sent = signal<ShareSummary[]>([]);
  readonly received = signal<ShareSummary[]>([]);
  readonly loading = signal(false);
  readonly failed = signal(false);
  private request?: Subscription;

  constructor(private svc: ShareService) {}

  ngOnInit() {
    this.reload();
  }

  ngOnDestroy() {
    this.request?.unsubscribe();
  }

  switchTo(tab: 'sent' | 'received') {
    this.tab.set(tab);
    this.reload();
  }

  reload() {
    // Drop a reply still on its way for the tab that was left.
    this.request?.unsubscribe();
    this.loading.set(true);
    this.failed.set(false);
    const onSentTab = this.tab() === 'sent';
    this.request = this.svc.list(onSentTab ? 'outbox' : 'inbox').subscribe({
      next: (rows) => {
        this.loading.set(false);
        (onSentTab ? this.sent : this.received).set(rows);
      },
      error: (error) => {
        console.error('Could not load shares', error);
        this.loading.set(false);
        this.failed.set(true);
      },
    });
  }

  copyLink(s: ShareSummary) {
    const base = location.origin + '/shared/';
    navigator.clipboard?.writeText(base + s.shareId);
  }

  revoke(s: ShareSummary) {
    if (!confirm(`Revoke share to ${s.recipientEmail}?`)) return;
    this.svc.revoke(s.shareId).subscribe(() => this.reload());
  }

  statusLabel(s: ShareSummary): string {
    if (s.revokedAt) return 'Revoked';
    if (s.expiresAt && new Date(s.expiresAt) < new Date()) return 'Expired';
    return 'Active';
  }
}
