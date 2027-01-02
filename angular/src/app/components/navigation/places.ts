export interface Place {
  label: string;
  path: string;
  testId: string;
  icon: string;
  /** Addresses, and everything below them, that belong to this place. */
  covers: readonly string[];
}

/** The pages people come to the app for. */
export const MAIN_PLACES: readonly Place[] = [
  { label: 'Trips', path: '/trips', testId: 'nav-trips', icon: 'fa-fish', covers: ['/trips', '/trip', '/newtrip'] },
  { label: 'My shares', path: '/shares', testId: 'nav-shares', icon: 'fa-share-nodes', covers: ['/shares', '/shared'] },
];

/** The More items that are pages. Sign out, the email and the version follow them. */
export const MORE_LINKS: readonly Place[] = [
  { label: 'Settings', path: '/settings', testId: 'nav-settings', icon: 'fa-gear', covers: ['/settings', '/debug'] },
  { label: 'FAQ', path: '/faq', testId: 'nav-faq', icon: 'fa-circle-question', covers: ['/faq'] },
];

/** The phone's last tab, which opens a page listing the More items. */
export const MORE_TAB: Place = {
  label: 'More',
  path: '/more',
  testId: 'nav-more',
  icon: 'fa-ellipsis',
  covers: ['/more', ...MORE_LINKS.flatMap(link => link.covers)],
};

/** The value of aria-current for a link to this place, on the page at `path`. */
export function currentOf(place: Place, path: string): 'page' | 'true' | null {
  if (path === place.path) return 'page';
  return place.covers.some(c => path === c || path.startsWith(`${c}/`)) ? 'true' : null;
}
