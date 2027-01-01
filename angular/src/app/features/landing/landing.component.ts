import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FAQ } from '../faq/faq-entries';
import { FaqListComponent } from '../faq/faq-list.component';

/** A picture in public/screens, taken by e2e/screenshots/capture.mjs. */
export interface Shot {
  file: string;
  width: number;
  height: number;
  alt: string;
}

export interface Feature {
  title: string;
  text: string;
  /** The page shows no gap without it. */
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
  /** The picture beside the pitch. Without it, the app's icon is there. */
  heroShot?: Shot = { file: 'log.png', width: 860, height: 1720, alt: 'Logging a catch: a button for each size of fish' };

  features: readonly Feature[] = [
    {
      title: 'Log a catch in a tap',
      text: 'On a trip, tap the size of the fish. The species, time and your position are filled in. You can also enter the details yourself, with the length.',
      shot: { file: 'details.png', width: 860, height: 1280, alt: 'Adding a catch: species, time, size, length and position' },
    },
    {
      title: 'See where they were',
      text: "Put a trip's catches on a map, and see how each one fits the moon, sunrise and bite times.",
      shot: { file: 'catches.png', width: 860, height: 1280, alt: 'The catches of a trip, each with its size, length and bite time' },
    },
    {
      title: 'Look back by season',
      text: 'The trip list can show just the trips from around this time of year, with your notes and how each one rated.',
      shot: { file: 'trips.png', width: 860, height: 1280, alt: 'The trip list, with the notes of trips from this time of year' },
    },
    {
      title: 'Share your spots',
      text: 'Send trips to a friend by email. Their map can keep your exact spots to yourself.',
      shot: { file: 'share.png', width: 860, height: 1280, alt: 'Sharing a trip with a friend by email, with the locations fuzzed' },
    },
    {
      title: 'Fish without a signal',
      text: 'Start trips and log catches offline. They are sent when you are back in range.',
      shot: { file: 'offline.png', width: 860, height: 1280, alt: 'The trip list, with a new trip waiting to be sent' },
    },
  ];

  protected readonly steps = [
    { title: 'Pick your species', text: 'Choose the fish you target, and the one you catch most.' },
    { title: 'Start a trip', text: 'Log each fish as you land it.' },
    { title: 'End the trip', text: 'Rate it and add notes, so you know what worked next time.' },
  ];

  protected readonly questions = FAQ.filter(entry => entry.onLanding);
}
