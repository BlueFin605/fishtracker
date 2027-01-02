import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { Subject } from 'rxjs';
import { SetupComponent } from './setup.component';
import { ApiService, ProfileDetails, SettingsDetails } from '../../services/api.service';
import { FishTrackerSettingsService } from '../../services/fish-tracker-settings.service';

describe('SetupComponent', () => {
  let fixture: ComponentFixture<SetupComponent>;
  let settings: Subject<SettingsDetails>;
  let added: Subject<SettingsDetails>;
  let saved: Subject<ProfileDetails>;
  const postProfile = jasmine.createSpy('postProfile');
  const navigate = jasmine.createSpy('navigate');

  const page = () => fixture.nativeElement as HTMLElement;
  const text = async () => {
    await fixture.whenStable();
    return page().textContent as string;
  };
  const click = async (label: string) => {
    const button = Array.from(page().querySelectorAll('button')).find((b) => b.textContent?.trim() === label);
    button!.click();
    await fixture.whenStable();
  };
  const nameBox = () => page().querySelector<HTMLInputElement>('.add-species-row input')!;
  const add = async (name: string) => {
    nameBox().value = name;
    nameBox().dispatchEvent(new Event('input'));
    await click('Add');
  };

  beforeEach(async () => {
    settings = new Subject();
    added = new Subject();
    saved = new Subject();
    postProfile.calls.reset();
    postProfile.and.callFake(() => saved);
    navigate.calls.reset();
    await TestBed.configureTestingModule({
      imports: [SetupComponent],
      providers: [
        // As the app runs: nothing but the page itself says when to draw again.
        provideZonelessChangeDetection(),
        { provide: ApiService, useValue: { getSettings: () => settings, addSpecies: () => added, postProfile } },
        { provide: Router, useValue: { navigate } },
        { provide: FishTrackerSettingsService, useValue: { updateSettingsCache: () => {} } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(SetupComponent);
    fixture.autoDetectChanges();
    await fixture.whenStable();
  });

  it('shows the species when they arrive', async () => {
    settings.next({ species: ['Snapper', 'Kingfish'] });
    expect(await text()).toContain('Kingfish');
  });

  it('says so when the species cannot be loaded', async () => {
    settings.error(new Error('down'));
    expect(await text()).toContain('Failed to load species list.');
  });

  it('shows an added species, ticked, and empties the box', async () => {
    settings.next({ species: ['Snapper'] });
    await add('kahawai');
    added.next({ species: ['Snapper', 'Kahawai'] });
    expect(await text()).toContain('Kahawai');
    expect(page().querySelector<HTMLInputElement>('#Kahawai')!.checked).toBeTrue();
    expect(nameBox().value).toBe('');
  });

  it('says so when a species cannot be added', async () => {
    await add('kahawai');
    added.error(new Error('down'));
    expect(await text()).toContain('Failed to add species.');
  });

  it('saves what was picked, and says so when that fails', async () => {
    settings.next({ species: ['Snapper'] });
    await fixture.whenStable();
    page().querySelector<HTMLInputElement>('#Snapper')!.click();
    await fixture.whenStable();
    await click('Next');
    await click('Start Fishing');
    expect(postProfile).toHaveBeenCalledOnceWith({ species: ['Snapper'], defaultSpecies: 'Snapper' });
    saved.error(new Error('down'));
    expect(await text()).toContain('Failed to save profile.');
    expect(navigate).not.toHaveBeenCalled();
  });
});
