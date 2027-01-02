import { NgZone } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { SwUpdate } from '@angular/service-worker';
import { Subject } from 'rxjs';
import { RELOAD_PAGE, UpdateService } from './update.service';

describe('UpdateService', () => {
  let versionUpdates: Subject<any>;
  let sw: any;
  let reload: jasmine.Spy;
  let visibilityHandlers: Array<() => void>;
  let intervalInZone: boolean[];
  const flush = () => new Promise<void>(r => setTimeout(r));

  function setup(isEnabled = true): UpdateService {
    versionUpdates = new Subject<any>();
    sw = {
      isEnabled,
      versionUpdates,
      checkForUpdate: jasmine.createSpy('checkForUpdate').and.resolveTo(false),
      activateUpdate: jasmine.createSpy('activateUpdate').and.resolveTo(true),
    };
    reload = jasmine.createSpy('reload');
    TestBed.configureTestingModule({
      providers: [
        { provide: SwUpdate, useValue: sw },
        { provide: RELOAD_PAGE, useValue: reload },
      ],
    });
    return TestBed.inject(UpdateService);
  }

  beforeEach(() => {
    // Capture document listeners / intervals instead of registering them for real,
    // so nothing leaks into other specs.
    visibilityHandlers = [];
    const realAdd = document.addEventListener.bind(document);
    spyOn(document, 'addEventListener').and.callFake(((type: string, handler: any, opts?: any) => {
      if (type === 'visibilitychange') visibilityHandlers.push(handler);
      else realAdd(type, handler, opts);
    }) as any);
    intervalInZone = [];
    spyOn(window, 'setInterval').and.callFake((() => {
      intervalInZone.push(NgZone.isInAngularZone());
      return 0;
    }) as any);
  });

  const ready = (hash?: string) => versionUpdates.next({ type: 'VERSION_READY', ...(hash && { latestVersion: { hash } }) });

  it('(a) offers the update when VERSION_READY is emitted, and reloads nothing by itself', () => {
    const service = setup();
    service.start();
    expect(service.offered()).toBeFalse();
    ready();
    expect(service.offered()).toBeTrue();
    expect(sw.activateUpdate).not.toHaveBeenCalled();
    expect(reload).not.toHaveBeenCalled();
  });

  it('(b) update activates the new version then reloads', async () => {
    const service = setup();
    await service.update();
    expect(sw.activateUpdate).toHaveBeenCalled();
    expect(reload).toHaveBeenCalled();
  });

  it('(b2) update still reloads when switching directly fails', async () => {
    const service = setup();
    sw.activateUpdate.and.rejectWith(new Error('no'));
    await service.update();
    expect(reload).toHaveBeenCalled();
  });

  it('(c) other event types open nothing', () => {
    const service = setup();
    service.start();
    versionUpdates.next({ type: 'VERSION_DETECTED' });
    versionUpdates.next({ type: 'NO_NEW_VERSION_DETECTED' });
    expect(service.offered()).toBeFalse();
  });

  it('(d) does nothing when the service worker is disabled', async () => {
    const service = setup(false);
    service.start();
    versionUpdates.next({ type: 'VERSION_READY' });
    expect(service.offered()).toBeFalse();
    expect(visibilityHandlers.length).toBe(0);
    expect(await service.checkNow()).toBe('latest');
    expect(sw.checkForUpdate).not.toHaveBeenCalled();
  });

  it('(e) checks for an update when the document becomes visible', () => {
    const service = setup();
    service.start();
    expect(visibilityHandlers.length).toBe(1);
    spyOnProperty(document, 'visibilityState', 'get').and.returnValue('visible');
    visibilityHandlers[0]();
    expect(sw.checkForUpdate).toHaveBeenCalled();
  });

  it('(f) checkNow says ready when one is found, and latest only when told there is none', async () => {
    const service = setup();
    sw.checkForUpdate.and.resolveTo(true);
    expect(await service.checkNow()).toBe('ready');
    sw.checkForUpdate.and.callFake(async () => {
      versionUpdates.next({ type: 'NO_NEW_VERSION_DETECTED' });
      return false;
    });
    expect(await service.checkNow()).toBe('latest');
  });

  it('(f2) checkNow says failed when the check throws, or the new version could not be downloaded', async () => {
    const service = setup();
    spyOn(console, 'warn');
    sw.checkForUpdate.and.rejectWith(new Error('offline'));
    expect(await service.checkNow()).toBe('failed');
    sw.checkForUpdate.and.resolveTo(false);
    expect(await service.checkNow()).toBe('failed');
  });

  it('(g) schedules the periodic check outside the Angular zone', () => {
    const service = setup();
    TestBed.inject(NgZone).run(() => service.start());
    expect(intervalInZone).toEqual([false]);
  });

  it('(h) remembers a ready update: checkNow returns true without asking the SW', async () => {
    const service = setup();
    service.start();
    expect(service.updateReady).toBeFalse();
    ready();
    expect(service.updateReady).toBeTrue();
    expect(await service.checkNow()).toBe('ready');
    expect(sw.checkForUpdate).not.toHaveBeenCalled();
  });

  it('(i) Later keeps it quiet, and showPrompt offers it again', () => {
    const service = setup();
    service.start();
    ready('one');
    service.later();
    expect(service.offered()).toBeFalse();
    expect(service.updateReady).toBeTrue();
    service.showPrompt();
    expect(service.offered()).toBeTrue();
  });

  it('(j) stays quiet when the same version is announced again, and asks for another one', () => {
    const service = setup();
    service.start();
    ready('one');
    service.later();
    ready('one');
    expect(service.offered()).toBeFalse();
    ready('two');
    expect(service.offered()).toBeTrue();
  });

  it('(k) after Later still looks for a newer version', async () => {
    const service = setup();
    service.start();
    ready('one');
    service.later();
    expect(await service.checkNow()).toBe('ready');
    expect(sw.checkForUpdate).toHaveBeenCalled();
    expect(service.offered()).toBeFalse();
  });
});
