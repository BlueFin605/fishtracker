import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { UpdateService } from '../../services/update.service';

/** Says a new version is out and offers it. Always in the page, so a screen reader announces it when it fills. */
@Component({
  selector: 'app-update-bar',
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <div role="status">
      @if (updates.offered()) {
        <div class="bar" data-testid="update-bar">
          <span>A new version is ready. Updating loses anything you have not saved.</span>
          <span class="buttons">
            <button type="button" data-testid="update-now" (click)="updates.update()">Update</button>
            <button type="button" class="later" data-testid="update-later" (click)="updates.later()">Later</button>
          </span>
        </div>
      }
    </div>
  `,
  styles: `
    div {
      margin: 0;
    }
    .bar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px 16px;
      padding: 8px 16px;
      background: #e8edf2;
      border-bottom: 2px solid #1a3a5c;
      color: #212121;
    }
    .buttons {
      display: flex;
      gap: 8px;
      margin-left: auto;
    }
    button {
      min-height: 48px;
    }
    .later {
      background: #fff;
      color: #1a3a5c;
      border: 1px solid #1a3a5c;
    }
    .later:hover {
      background: #f5f5f5;
    }
  `,
})
export class UpdateBarComponent {
  protected readonly updates = inject(UpdateService);
}
