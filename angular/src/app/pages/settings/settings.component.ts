import { Component, ChangeDetectionStrategy, ChangeDetectorRef, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IndexedDbService } from '../../services/offline/indexed-db.service';
import { environment } from '../../../environments/environment';
import { UpdateService } from '../../services/update.service';
import { ConnectivityService } from '../../services/connectivity.service';
import { SessionService } from '../../services/session.service';
import { LOAD_PAGE } from '../../services/load-page';
import { appVersion } from '../../app-version';
import { SpeciesSettingsComponent } from './species-settings.component';

/** How long to wait for the browser to answer a delete before restarting anyway. */
const DELETE_TIMEOUT_MS = 3000;

/**
 * Deletes a database. Our own open connection holds the delete back ("blocked") until the page is loaded again, so
 * that counts as under way, as does no answer at all.
 */
function deleteDatabase(name: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.deleteDatabase(name);
    const timer = setTimeout(resolve, DELETE_TIMEOUT_MS);
    const done = () => { clearTimeout(timer); resolve(); };
    request.onsuccess = done;
    request.onblocked = done;
    request.onerror = () => { clearTimeout(timer); reject(request.error); };
  });
}

@Component({
  standalone: true,
  selector: 'app-settings',
  templateUrl: './settings.component.html',
  styleUrls: ['./settings.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [RouterLink, SpeciesSettingsComponent],
})
export class SettingsComponent {
  private readonly db = inject(IndexedDbService);
  private readonly updates = inject(UpdateService);
  private readonly connectivity = inject(ConnectivityService);
  private readonly loadPage = inject(LOAD_PAGE);
  private readonly changes = inject(ChangeDetectorRef);
  protected readonly session = inject(SessionService);

  /** Undefined until counted, null when it could not be counted. */
  pendingCount: number | null | undefined;
  buildVersion = appVersion();
  buildDate = environment.buildDate;
  updateStatus = '';
  clearFailed = false;

  constructor() {
    void this.loadPendingCount();
  }

  async loadPendingCount(): Promise<void> {
    try {
      this.pendingCount = await this.db.getSyncQueueCount();
    } catch (error) {
      console.error('Could not count the items waiting to sync', error);
      this.pendingCount = null;
    }
    this.changes.markForCheck();
  }

  async clearCache(): Promise<void> {
    // Counted again now: more may be waiting than when the page opened.
    await this.loadPendingCount();
    const warning = this.pendingWarning();
    if (warning && !confirm(warning)) return;

    this.clearFailed = false;
    try {
      await deleteDatabase(`fishtracker-${this.db.currentSubjectId()}`);
    } catch (e) {
      console.error('Failed to clear cache', e);
      this.clearFailed = true;
      this.changes.markForCheck();
      return;
    }
    // A full load closes the open database, which lets the delete finish, and starts the services again.
    this.loadPage('/trips');
  }

  /** What to ask before clearing, or nothing when it is known that nothing would be lost. */
  private pendingWarning(): string | null {
    if (this.pendingCount === 0) return null;
    return this.pendingCount
      ? `You have ${this.pendingCount} unsynced item(s). Clearing saved data will lose this data. Continue?`
      : 'Could not check whether anything is waiting to sync. Clearing saved data may lose it. Continue?';
  }

  async checkForUpdates(): Promise<void> {
    this.updateStatus = 'Checking...';
    const found = await this.updates.checkNow();
    if (this.updates.updateReady) {
      this.updateStatus = 'Update ready — tap Update';
      this.updates.showPrompt();
    } else if (found === 'ready') {
      this.updateStatus = 'Update found — use the Update button in the banner';
    } else if (found === 'failed' || !this.connectivity.isOnline()) {
      this.updateStatus = "Couldn't check for updates (offline?)";
    } else {
      this.updateStatus = 'You are on the latest version';
    }
    this.changes.markForCheck();
  }
}
