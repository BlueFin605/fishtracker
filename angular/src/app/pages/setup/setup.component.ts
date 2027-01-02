import { Component, OnInit, ChangeDetectionStrategy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { SpeciesSelector } from '../../components/species-selector-component/species-selector.component';
import { ApiService, SettingsDetails } from '../../services/api.service';
import { FishTrackerSettingsService } from '../../services/fish-tracker-settings.service';

@Component({
  standalone: true,
  selector: 'app-setup',
  templateUrl: './setup.component.html',
  styleUrls: ['./setup.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [CommonModule, FormsModule, SpeciesSelector]
})
export class SetupComponent implements OnInit {
  step: number = 1;
  defaultSpecies: string = '';
  // Signals, because the app runs without zone.js: a plain field set by a reply would not be drawn.
  readonly settings = signal<SettingsDetails>({ species: [] });
  readonly selectedSpecies = signal<string[]>([]);
  readonly newSpeciesName = signal('');
  readonly error = signal('');

  constructor(private apiService: ApiService, private router: Router, private settingsService: FishTrackerSettingsService) {}

  ngOnInit(): void {
    this.apiService.getSettings().subscribe({
      next: (s) => this.settings.set(s),
      error: (error) => this.fail('Failed to load species list.', error)
    });
  }

  addSpecies(): void {
    const name = this.newSpeciesName().trim();
    if (!name) return;

    this.error.set('');
    this.apiService.addSpecies(name).subscribe({
      next: (updatedSettings) => {
        this.settings.set(updatedSettings);
        this.settingsService.updateSettingsCache(updatedSettings);
        const titleCased = name.replace(/\w\S*/g, w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());
        if (!this.selectedSpecies().includes(titleCased)) {
          this.selectedSpecies.update((picked) => [...picked, titleCased]);
        }
        this.newSpeciesName.set('');
      },
      error: (error) => this.fail('Failed to add species. Please try again.', error)
    });
  }

  nextStep(): void {
    if (this.selectedSpecies().length === 0) return;
    this.step = 2;
    if (this.selectedSpecies().length === 1) {
      this.defaultSpecies = this.selectedSpecies()[0];
    }
  }

  backToStep1(): void {
    this.step = 1;
  }

  selectDefault(species: string): void {
    this.defaultSpecies = species;
  }

  complete(): void {
    if (!this.defaultSpecies) return;

    this.error.set('');
    this.apiService.postProfile({
      species: this.selectedSpecies(),
      defaultSpecies: this.defaultSpecies
    }).subscribe({
      next: () => this.router.navigate(['/trips']),
      error: (error) => this.fail('Failed to save profile. Please try again.', error)
    });
  }

  private fail(message: string, error: unknown): void {
    console.error(message, error);
    this.error.set(message);
  }

  onSpeciesSelected(species: string[]): void {
    this.selectedSpecies.set(species);
    if (this.defaultSpecies && !species.includes(this.defaultSpecies)) {
      this.defaultSpecies = '';
    }
  }
}
