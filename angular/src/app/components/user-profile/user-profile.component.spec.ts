import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { UserProfileComponent } from './user-profile.component';
import { AuthenticationService, UserProfile } from '../../services/authentication.service';

describe('UserProfileComponent', () => {
  it('shows who is signed in when the reply arrives', async () => {
    const reply = new Subject<UserProfile>();
    await TestBed.configureTestingModule({
      imports: [UserProfileComponent],
      providers: [
        provideZonelessChangeDetection(),
        { provide: AuthenticationService, useValue: { getUserInfo: () => reply } },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(UserProfileComponent);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    reply.next({ name: 'Sam', email: 'sam@example.com' });
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('sam@example.com');
  });
});
