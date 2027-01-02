import { Component, DestroyRef, OnInit, inject, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { SpeciesSelector } from '../../components/species-selector-component/species-selector.component';
import { ApiService, ProfileDetails, SettingsDetails } from '../../services/api.service';
import { ConnectivityService } from '../../services/connectivity.service';
import { FishTrackerSettingsService } from '../../services/fish-tracker-settings.service';
import { SessionService } from '../../services/session.service';

/** The app's own choices on the Settings page. They are read from and saved to the API, so need a connection. */
@Component({
  selector: 'app-species-settings',
  templateUrl: './species-settings.component.html',
  styleUrl: './species-settings.component.css',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [CommonModule, FormsModule, SpeciesSelector],
})
export class SpeciesSettingsComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly settingsService = inject(FishTrackerSettingsService);
  private readonly connectivity = inject(ConnectivityService);
  private readonly session = inject(SessionService);
  private readonly changes = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);

  state: 'waiting' | 'loading' | 'ready' | 'failed' = 'waiting';
  online = true;
  profileDetails: ProfileDetails = { species: [], defaultSpecies: '' };
  settings: SettingsDetails = { species: [] };
  newSpeciesName = '';
  addSpeciesError = '';
  saveSuccess = false;
  saveError = false;

  /** Standing in for an offline user, there is no sign-in to call the API with. */
  get signedInForReal(): boolean {
    return !this.session.isProxy;
  }

  get canSend(): boolean {
    return this.online && this.signedInForReal;
  }

  ngOnInit(): void {
    this.connectivity.online$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(online => {
      this.online = online;
      // Once loaded, leave it alone: loading again would undo unsaved choices.
      if (this.state !== 'ready' && this.state !== 'loading') this.load();
      this.changes.markForCheck();
    });
  }

  load(): void {
    if (!this.canSend) return;
    this.state = 'loading';
    forkJoin([this.api.getProfile(), this.api.getSettings()])
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ([profile, settings]) => {
          this.profileDetails = profile;
          this.settings = settings;
          this.state = 'ready';
          this.changes.markForCheck();
        },
        error: error => {
          this.state = 'failed';
          console.error('Error loading species', error);
          this.changes.markForCheck();
        },
      });
  }

  save(): void {
    if (!this.canSend) return;
    this.saveSuccess = false;
    this.saveError = false;
    this.api.postProfile(this.profileDetails).subscribe({
      next: () => {
        this.saveSuccess = true;
        this.changes.markForCheck();
      },
      error: error => {
        this.saveError = true;
        console.error('Error updating profile', error);
        this.changes.markForCheck();
      },
    });
  }

  addSpecies(): void {
    const name = this.newSpeciesName.trim();
    if (!name || !this.canSend) return;

    this.addSpeciesError = '';
    this.api.addSpecies(name).subscribe({
      next: updatedSettings => {
        this.settings = updatedSettings;
        this.settingsService.updateSettingsCache(updatedSettings);
        const titleCased = name.replace(/\w\S*/g, w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());
        if (!this.profileDetails.species.includes(titleCased)) {
          this.profileDetails.species = [...this.profileDetails.species, titleCased];
        }
        this.newSpeciesName = '';
        this.changes.markForCheck();
      },
      error: error => {
        this.addSpeciesError = 'Failed to add species. Please try again.';
        console.error('Error adding species', error);
        this.changes.markForCheck();
      },
    });
  }
}
