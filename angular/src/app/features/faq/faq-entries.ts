export interface FaqEntry {
  /** Opens the question from an address: /faq#sharing. Links may be shared, so do not change one. */
  id: string;
  question: string;
  answer: string;
  onLanding?: boolean;
}

/** Every question, in order. The FAQ page shows them all, the landing page those marked for it. */
export const FAQ: readonly FaqEntry[] = [
  {
    id: 'what',
    question: 'What is FishTracker?',
    answer:
      'A log of your fishing trips and catches. It keeps what you caught, when and where, shows a trip on a map, and lets you share trips with people you choose.',
    onLanding: true,
  },
  {
    id: 'privacy',
    question: 'Who can see my trips and spots?',
    answer:
      'Other people see your trips only if you share them. The one exception is the list of species: a species you add can be picked by everyone.',
    onLanding: true,
  },
  {
    id: 'sharing',
    question: 'What does someone see when I share a trip?',
    answer:
      'They get an email with a link, and must sign in with the address you sent it to. They see a map with the species, size, length and time of each catch. The share is a copy of the trip as it was, including its notes and rating, so later changes are not added. The email also has a small map picture, which anyone with its web address can open.',
  },
  {
    id: 'exact-spots',
    question: 'Can I share a trip without giving away my exact spots?',
    answer:
      'Yes. Leave "Fuzz locations" on when you share, and each catch is moved by up to 200 metres. It is on unless you turn it off.',
    onLanding: true,
  },
  {
    id: 'stop-sharing',
    question: 'Can I stop sharing?',
    answer:
      'Yes. Open My shares and choose Revoke, and the link stops working. You can also have a share end after 7, 30 or 90 days. Deleting a trip does not end a share of it, so revoke that too.',
  },
  {
    id: 'offline',
    question: 'Does it work without a signal?',
    answer:
      'Yes, once you have signed in and set up on that device. You can start a trip, log catches and end the trip, and they are sent when you have a connection again. Maps, sharing and changing your species need a connection.',
    onLanding: true,
  },
  {
    id: 'bite-times',
    question: 'What is the bite time on a catch?',
    answer:
      'It says if you caught the fish near a major or a minor bite time. Major ones are when the moon is overhead or underfoot, and minor ones are at moonrise and moonset. It is worked out after the catch has been sent. It is a rule of thumb, not a forecast.',
  },
  {
    id: 'relevant',
    question: 'Why are some of my trips missing from the list?',
    answer:
      'The list can show only trips from around this time of year, in any year. Turn off "Relevant Trips Only" above the list to see them all.',
  },
  {
    id: 'species',
    question: 'What if my species is not listed?',
    answer: 'Add it in Settings, or when you first set up. It is then there for everyone to use.',
  },
  {
    id: 'install',
    question: 'How do I install it?',
    answer:
      "On Android or a computer, choose Install app or Add to Home screen in the browser's menu. On an iPhone, open it in Safari and choose Share, then Add to Home Screen.",
    onLanding: true,
  },
  {
    id: 'cost',
    question: 'Is it free?',
    answer: 'Yes. It is a personal project and has no charge.',
  },
];
