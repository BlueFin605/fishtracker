import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { UpdateService } from '../../services/update.service';
import { UpdateBarComponent } from './update-bar.component';

describe('UpdateBarComponent', () => {
  const offered = signal(false);
  let update: jasmine.Spy;
  let later: jasmine.Spy;

  beforeEach(() => {
    offered.set(false);
    update = jasmine.createSpy('update');
    later = jasmine.createSpy('later');
    TestBed.configureTestingModule({ providers: [{ provide: UpdateService, useValue: { offered, update, later } }] });
  });

  function render() {
    const fixture = TestBed.createComponent(UpdateBarComponent);
    fixture.detectChanges();
    return fixture;
  }

  const button = (page: HTMLElement, id: string) => page.querySelector<HTMLButtonElement>(`[data-testid="${id}"]`)!;

  it('says nothing until there is an update, in a region that is always there', () => {
    const page: HTMLElement = render().nativeElement;
    expect(page.querySelector('[role="status"]')!.textContent!.trim()).toBe('');
  });

  it('warns that unsaved work is lost, and offers Update and Later', () => {
    offered.set(true);
    const page: HTMLElement = render().nativeElement;
    expect(page.textContent).toContain('Updating loses anything you have not saved.');
    button(page, 'update-later').click();
    expect(later).toHaveBeenCalled();
    expect(update).not.toHaveBeenCalled();
    button(page, 'update-now').click();
    expect(update).toHaveBeenCalled();
  });
});
