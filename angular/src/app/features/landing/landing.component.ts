import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FAQ } from '../faq/faq-entries';
import { FaqListComponent } from '../faq/faq-list.component';

/** A picture in public/screens. */
export interface Shot {
  file: string;
  width: number;
  height: number;
  alt: string;
}

export interface Feature {
  title: string;
  text: string;
  /** Left out until there is a screenshot. The page shows no gap without it. */
  shot?: Shot;
}

/** Public page at `/` for people who are not signed in. */
@Component({
  selector: 'app-landing',
  imports: [RouterLink, FaqListComponent],
  templateUrl: './landing.component.html',
  styleUrl: './landing.component.css',
})
export class LandingComponent {
  /** The picture beside the pitch. Until it is set, the app's icon is there. */
  heroShot?: Shot;

  features: readonly Feature[] = [
    {
      title: 'Log a catch in a tap',
      text: 'On a trip, tap the size of the fish. The species, time and your position are filled in. You can also enter the details yourself, with the length.',
    },
    {
      title: 'See where they were',
      text: "Put a trip's catches on a map, and see how each one fits the moon, sunrise and bite times.",
    },
    {
      title: 'Look back by season',
      text: 'The trip list can show just the trips from around this time of year, with your notes and how each one rated.',
    },
    {
      title: 'Share your spots',
      text: 'Send trips to a friend by email. Their map can keep your exact spots to yourself.',
    },
    {
      title: 'Fish without a signal',
      text: 'Start trips and log catches offline. They are sent when you are back in range.',
    },
  ];

  protected readonly steps = [
    { title: 'Pick your species', text: 'Choose the fish you target, and the one you catch most.' },
    { title: 'Start a trip', text: 'Log each fish as you land it.' },
    { title: 'End the trip', text: 'Rate it and add notes, so you know what worked next time.' },
  ];

  protected readonly questions = FAQ.filter(entry => entry.onLanding);
}
