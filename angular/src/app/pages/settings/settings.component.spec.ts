import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { SettingsComponent } from './settings.component';
import { IndexedDbService } from '../../services/offline/indexed-db.service';
import { AuthenticationService } from '../../services/authentication.service';
import { UpdateCheck, UpdateService } from '../../services/update.service';
import { ConnectivityService } from '../../services/connectivity.service';
import { of } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiService } from '../../services/api.service';
import { FishTrackerSettingsService } from '../../services/fish-tracker-settings.service';
import { SessionService } from '../../services/session.service';
import { LOAD_PAGE } from '../../services/load-page';

describe('SettingsComponent', () => {
  let db: jasmine.SpyObj<IndexedDbService>;
  let updates: jasmine.SpyObj<UpdateService> & { updateReady: boolean };
  let online: boolean;
  let loadPage: jasmine.Spy;

  function create(): SettingsComponent {
    return TestBed.createComponent(SettingsComponent).componentInstance;
  }

  function render(): HTMLElement {
    const fixture = TestBed.createComponent(SettingsComponent);
    fixture.detectChanges();
    return fixture.nativeElement;
  }

  /** Answers the delete the way the browser would, or not at all. */
  function stubDelete(outcome: 'success' | 'error' | 'blocked' | 'silent'): jasmine.Spy {
    return spyOn(indexedDB, 'deleteDatabase').and.callFake(() => {
      const request = {} as IDBOpenDBRequest;
      if (outcome !== 'silent') {
        queueMicrotask(() => request[`on${outcome}`]?.call(request, new Event(outcome) as IDBVersionChangeEvent));
      }
      return request;
    });
  }

  beforeEach(() => {
    localStorage.clear();
    db = jasmine.createSpyObj('IndexedDbService', ['getSyncQueueCount', 'currentSubjectId']);
    db.getSyncQueueCount.and.resolveTo(0);
    updates = jasmine.createSpyObj('UpdateService', ['checkNow', 'showPrompt']) as any;
    updates.updateReady = false;
    online = true;
    loadPage = jasmine.createSpy('loadPage');
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: IndexedDbService, useValue: db },
        { provide: AuthenticationService, useValue: {} },
        { provide: UpdateService, useValue: updates },
        { provide: ConnectivityService, useValue: { isOnline: () => online, online$: of(false) } },
        { provide: SessionService, useValue: { isProxy: false, displayName: 'Test User', displayEmail: 'test.user@example.com' } },
        { provide: ApiService, useValue: {} },
        { provide: FishTrackerSettingsService, useValue: {} },
        { provide: LOAD_PAGE, useValue: loadPage },
      ],
    });
  });

  it('clear cache targets the proxy subject database when there are no tokens', async () => {
    db.currentSubjectId.and.returnValue('proxy-sub');
    const del = stubDelete('success');
    const c = create();
    await c.clearCache();
    expect(del).toHaveBeenCalledWith('fishtracker-proxy-sub');
  });

  it('restarts the app on Trips after clearing, so services start again', async () => {
    db.currentSubjectId.and.returnValue('sub-1');
    stubDelete('success');
    await create().clearCache();
    expect(loadPage).toHaveBeenCalledOnceWith('/trips');
  });

  it('says it could not clear, and does not reload, when the delete fails', async () => {
    stubDelete('error');
    const fixture = TestBed.createComponent(SettingsComponent);
    await fixture.componentInstance.clearCache();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-testid="clear-failed"]').textContent).toContain('Could not clear');
    expect(loadPage).not.toHaveBeenCalled();
  });

  it('says so when the delete cannot even be asked for', async () => {
    spyOn(indexedDB, 'deleteDatabase').and.throwError('denied');
    const c = create();
    await c.clearCache();
    expect(c.clearFailed).toBeTrue();
    expect(loadPage).not.toHaveBeenCalled();
  });

  it('restarts when our own open connection blocks the delete, which the restart lets finish', async () => {
    stubDelete('blocked');
    await create().clearCache();
    expect(loadPage).toHaveBeenCalledOnceWith('/trips');
  });

  it('restarts rather than hang when the browser never answers', async () => {
    stubDelete('silent');
    const c = create();
    jasmine.clock().install();
    try {
      const clearing = c.clearCache();
      // Let the count finish and the delete be asked for before moving the clock.
      for (let i = 0; i < 10; i++) await Promise.resolve();
      jasmine.clock().tick(5000);
      await clearing;
    } finally {
      jasmine.clock().uninstall();
    }
    expect(loadPage).toHaveBeenCalledOnceWith('/trips');
  });

  it('warns about unsynced items, and keeps everything when the warning is refused', async () => {
    db.getSyncQueueCount.and.resolveTo(2);
    const del = stubDelete('success');
    const confirm = spyOn(window, 'confirm').and.returnValue(false);
    await create().clearCache();
    expect(confirm).toHaveBeenCalledWith('You have 2 unsynced item(s). Clearing saved data will lose this data. Continue?');
    expect(del).not.toHaveBeenCalled();
    expect(loadPage).not.toHaveBeenCalled();
  });

  it('counts the unsynced items again when clearing, not only when the page opened', async () => {
    const c = create();
    db.getSyncQueueCount.and.resolveTo(1);
    stubDelete('success');
    const confirm = spyOn(window, 'confirm').and.returnValue(false);
    await c.clearCache();
    expect(confirm).toHaveBeenCalled();
  });

  const UNKNOWN = 'Could not check whether anything is waiting to sync. Clearing saved data may lose it. Continue?';

  it('asks before clearing when the waiting count cannot be read', async () => {
    db.getSyncQueueCount.and.rejectWith(new Error('broken'));
    db.currentSubjectId.and.returnValue('sub-1');
    const del = stubDelete('success');
    const confirm = spyOn(window, 'confirm').and.returnValue(true);
    await create().clearCache();
    expect(confirm).toHaveBeenCalledWith(UNKNOWN);
    expect(del).toHaveBeenCalledWith('fishtracker-sub-1');
    expect(loadPage).toHaveBeenCalledOnceWith('/trips');
  });

  it('keeps the data and does not reload when that warning is refused', async () => {
    db.getSyncQueueCount.and.rejectWith(new Error('broken'));
    const del = stubDelete('success');
    spyOn(window, 'confirm').and.returnValue(false);
    await create().clearCache();
    expect(del).not.toHaveBeenCalled();
    expect(loadPage).not.toHaveBeenCalled();
  });

  async function deviceText(): Promise<string> {
    const fixture = TestBed.createComponent(SettingsComponent);
    fixture.detectChanges();
    await new Promise(resolve => setTimeout(resolve));
    fixture.detectChanges();
    return fixture.nativeElement.textContent;
  }

  it('says when the waiting count could not be checked, never that nothing is waiting', async () => {
    db.getSyncQueueCount.and.rejectWith(new Error('broken'));
    const text = await deviceText();
    expect(text).toContain('Could not check whether anything is waiting to sync.');
    expect(text).not.toContain('Nothing is waiting');
  });

  it('does not say nothing is waiting before the count is in', () => {
    db.getSyncQueueCount.and.returnValue(new Promise<number>(() => {}));
    expect(render().textContent).not.toContain('Nothing is waiting');
  });

  it('says nothing is waiting once the count is zero', async () => {
    expect(await deviceText()).toContain('Nothing is waiting to sync.');
  });

  it('shows the sections in order, with the name and email once', () => {
    const page = render();
    expect(Array.from(page.querySelectorAll('h2')).map(h => h.textContent!.trim()))
      .toEqual(['Species', 'Account', 'This device', 'About']);
    expect(page.textContent!.split('test.user@example.com').length - 1).toBe(1);
    expect(page.textContent!.split('Test User').length - 1).toBe(1);
  });

  it('opens offline, saying the species need a connection', () => {
    online = false;
    expect(render().querySelector('[data-testid="species-offline"]')?.textContent).toContain('need a connection');
  });

  it('shows the version and a link to Debug under About', () => {
    const page = render();
    expect(page.querySelector('[data-testid="app-version"]')?.textContent).toContain('built ' + environment.buildDate);
    expect(page.querySelector('a[href="/debug"]')).toBeTruthy();
    expect(page.querySelector('[data-testid="check-for-updates"]')).toBeTruthy();
  });

  it('checkForUpdates reports an update when one is found', async () => {
    let resolve!: (v: UpdateCheck) => void;
    updates.checkNow.and.returnValue(new Promise<UpdateCheck>(r => (resolve = r)));
    const c = create();
    const p = c.checkForUpdates();
    expect(c.updateStatus).toBe('Checking...');
    resolve('ready');
    await p;
    expect(c.updateStatus).toBe('Update found — use the Update button in the banner');
  });

  it('checkForUpdates reports latest version when none found', async () => {
    updates.checkNow.and.resolveTo('latest');
    const c = create();
    await c.checkForUpdates();
    expect(c.updateStatus).toBe('You are on the latest version');
  });

  it('says it could not check when offline', async () => {
    online = false;
    updates.checkNow.and.resolveTo('latest');
    const c = create();
    await c.checkForUpdates();
    expect(c.updateStatus).toBe("Couldn't check for updates (offline?)");
  });

  it('says it could not check when the check fails while online', async () => {
    updates.checkNow.and.resolveTo('failed');
    const c = create();
    await c.checkForUpdates();
    expect(c.updateStatus).toBe("Couldn't check for updates (offline?)");
  });

  it('reports a ready update and offers it again', async () => {
    updates.updateReady = true;
    updates.checkNow.and.resolveTo('ready');
    const c = create();
    await c.checkForUpdates();
    expect(c.updateStatus).toBe('Update ready — tap Update');
    expect(updates.showPrompt).toHaveBeenCalled();
  });

  it('does not ask again when the update is merely found', async () => {
    updates.checkNow.and.resolveTo('ready');
    const c = create();
    await c.checkForUpdates();
    expect(updates.showPrompt).not.toHaveBeenCalled();
  });

  it('renders the build date in the template', () => {
    const fixture = TestBed.createComponent(SettingsComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('built ' + environment.buildDate);
  });
});
