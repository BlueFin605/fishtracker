import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BehaviorSubject, of, throwError } from 'rxjs';
import { ApiService } from '../../services/api.service';
import { ConnectivityService } from '../../services/connectivity.service';
import { FishTrackerSettingsService } from '../../services/fish-tracker-settings.service';
import { SessionService } from '../../services/session.service';
import { SpeciesSettingsComponent } from './species-settings.component';

describe('SpeciesSettingsComponent', () => {
  let api: jasmine.SpyObj<ApiService>;
  let online: BehaviorSubject<boolean>;
  let isProxy: boolean;
  let fixture: ComponentFixture<SpeciesSettingsComponent>;

  beforeEach(() => {
    api = jasmine.createSpyObj('ApiService', ['getProfile', 'getSettings', 'postProfile', 'addSpecies']);
    api.getProfile.and.returnValue(of({ species: ['Snapper'], defaultSpecies: 'Snapper' }));
    api.getSettings.and.returnValue(of({ species: ['Snapper', 'Kahawai'] }));
    online = new BehaviorSubject(true);
    isProxy = false;
    TestBed.configureTestingModule({
      providers: [
        { provide: ApiService, useValue: api },
        { provide: ConnectivityService, useValue: { online$: online, isOnline: () => online.value } },
        { provide: SessionService, useValue: { get isProxy() { return isProxy; } } },
        { provide: FishTrackerSettingsService, useValue: { updateSettingsCache: () => {} } },
      ],
    });
  });

  async function render(): Promise<HTMLElement> {
    fixture = TestBed.createComponent(SpeciesSettingsComponent);
    await settle();
    return fixture.nativeElement;
  }

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  const find = (page: HTMLElement, id: string) => page.querySelector<HTMLButtonElement>(`[data-testid="${id}"]`);

  it('shows the default and own species with a save button', async () => {
    const page = await render();
    expect(page.querySelectorAll('input[type="checkbox"]').length).toBe(2);
    expect(find(page, 'save-species')!.disabled).toBeFalse();
  });

  it('says it needs a connection when offline, and loads when back', async () => {
    online.next(false);
    const page = await render();
    expect(find(page, 'species-offline')).toBeTruthy();
    expect(api.getProfile).not.toHaveBeenCalled();
    expect(find(page, 'save-species')).toBeNull();

    online.next(true);
    await settle();
    expect(find(page, 'species-offline')).toBeNull();
    expect(find(page, 'save-species')).toBeTruthy();
  });

  it('does not call the API while standing in for an offline user', async () => {
    isProxy = true;
    const page = await render();
    expect(find(page, 'species-offline')!.textContent).toContain('Sign in');
    expect(api.getProfile).not.toHaveBeenCalled();
  });

  it('shows a failed load, without a form that could save over the real choices', async () => {
    api.getProfile.and.returnValue(throwError(() => new Error('down')));
    const page = await render();
    expect(page.querySelector('[role="alert"]')!.textContent).toContain("Couldn't load");
    expect(find(page, 'save-species')).toBeNull();

    api.getProfile.and.returnValue(of({ species: [], defaultSpecies: '' }));
    find(page, 'retry-species')!.click();
    await settle();
    expect(find(page, 'save-species')).toBeTruthy();
  });

  it('keeps unsaved choices through a lost connection, and holds saving until it is back', async () => {
    const page = await render();
    online.next(false);
    await settle();
    expect(find(page, 'save-species')!.disabled).toBeTrue();
    online.next(true);
    await settle();
    expect(find(page, 'save-species')!.disabled).toBeFalse();
    expect(api.getProfile).toHaveBeenCalledTimes(1);
  });

  it('does not lose unsaved choices when the connection drops and returns', async () => {
    const page = await render();
    const kahawai = page.querySelector<HTMLInputElement>('input[value="Kahawai"]')!;
    kahawai.click();
    await settle();
    online.next(false);
    await settle();
    online.next(true);
    await settle();
    expect(page.querySelector<HTMLInputElement>('input[value="Kahawai"]')!.checked).toBeTrue();
    expect(fixture.componentInstance.profileDetails.species).toEqual(['Snapper', 'Kahawai']);
  });

  it('loads again on reconnecting after a failed load', async () => {
    api.getProfile.and.returnValue(throwError(() => new Error('down')));
    const page = await render();
    api.getProfile.and.returnValue(of({ species: ['Snapper'], defaultSpecies: 'Snapper' }));
    online.next(false);
    await settle();
    online.next(true);
    await settle();
    expect(find(page, 'save-species')).toBeTruthy();
  });

  it('shows a species that could not be added, and keeps what was typed', async () => {
    api.addSpecies.and.returnValue(throwError(() => new Error('down')));
    const page = await render();
    fixture.componentInstance.newSpeciesName = 'Kingfish';
    fixture.componentInstance.addSpecies();
    await settle();
    expect(page.querySelector('[role="alert"]')!.textContent).toContain('Failed to add');
    expect(fixture.componentInstance.newSpeciesName).toBe('Kingfish');
  });

  it('selects a species once it is added', async () => {
    api.addSpecies.and.returnValue(of({ species: ['Snapper', 'Kahawai', 'Kingfish'] }));
    await render();
    fixture.componentInstance.newSpeciesName = 'kingfish';
    fixture.componentInstance.addSpecies();
    await settle();
    expect(fixture.componentInstance.profileDetails.species).toEqual(['Snapper', 'Kingfish']);
    expect(fixture.componentInstance.newSpeciesName).toBe('');
  });

  it('saves the chosen species and default, and says so', async () => {
    api.postProfile.and.returnValue(of({ species: ['Snapper', 'Kahawai'], defaultSpecies: 'Kahawai' }));
    const page = await render();
    page.querySelector<HTMLInputElement>('input[value="Kahawai"]')!.click();
    await settle();
    const select = page.querySelector<HTMLSelectElement>('#defaultSpecies')!;
    select.value = 'Kahawai';
    select.dispatchEvent(new Event('change'));
    await settle();
    find(page, 'save-species')!.click();
    await settle();
    expect(api.postProfile).toHaveBeenCalledOnceWith({ species: ['Snapper', 'Kahawai'], defaultSpecies: 'Kahawai' });
    expect(page.textContent).toContain('Species saved.');
  });

  it('shows a failed save', async () => {
    api.postProfile.and.returnValue(throwError(() => new Error('down')));
    const page = await render();
    find(page, 'save-species')!.click();
    await settle();
    expect(page.querySelector('[role="alert"]')!.textContent).toContain('Failed to save');
  });
});
