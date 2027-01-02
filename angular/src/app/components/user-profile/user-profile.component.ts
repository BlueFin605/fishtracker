import { Component, ChangeDetectionStrategy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthenticationService, UserProfile } from '../../services/authentication.service';

@Component({
  selector: 'app-user-profile',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './user-profile.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './user-profile.component.css'
})
export class UserProfileComponent {
  // udets: User | null | undefined;
    // A signal, because the app runs without zone.js: a plain field set by a reply would not be drawn.
    readonly udets = signal<UserProfile>({name:'name', email: 'email'});

    constructor(private authenticationService: AuthenticationService) {}

    ngOnInit(): void {
      this.authenticationService.getUserInfo().subscribe(
        data => {
          this.udets.set(data);
        },
        error => {
          console.error('Error fetching profile:', error);
        }
      );
    }    
  // constructor(public auth: AuthService) {
  //   this.udets = null;
  //   console.log('subscribe to users');
  //   auth.user$.subscribe(u =>  {
  //     console.log(`got user[${JSON.stringify(u)}]`);
  //     this.udets = u;
  //   });
  // }
}