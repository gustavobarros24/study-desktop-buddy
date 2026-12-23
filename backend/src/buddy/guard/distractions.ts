export interface DistractionService {
  readonly name: string;
  readonly hosts: readonly string[];
  readonly packages: readonly string[];
  readonly executables: readonly string[];
}

export const DISTRACTIONS: readonly DistractionService[] = [
  {
    name: 'Netflix',
    hosts: ['netflix.com'],
    packages: ['4DF9E0F8.Netflix'],
    executables: [],
  },
  {
    name: 'Instagram',
    hosts: ['instagram.com'],
    packages: ['Facebook.Instagram', 'Facebook.InstagramBeta'],
    executables: [],
  },
  {
    name: 'TikTok',
    hosts: ['tiktok.com'],
    packages: ['BytedancePte.Ltd.TikTok'],
    executables: [],
  },
  {
    name: 'Facebook',
    hosts: ['facebook.com', 'fb.com', 'fb.watch'],
    packages: ['Facebook.Facebook'],
    executables: [],
  },
  {
    name: 'X',
    hosts: ['x.com', 'twitter.com'],
    packages: ['9E2F88E3.Twitter'],
    executables: [],
  },
  {
    name: 'Reddit',
    hosts: ['reddit.com', 'redd.it'],
    packages: [],
    executables: [],
  },
  {
    name: 'Twitch',
    hosts: ['twitch.tv'],
    packages: [],
    executables: ['Twitch.exe'],
  },
  {
    name: 'Disney+',
    hosts: ['disneyplus.com'],
    packages: ['Disney.37853FC22B2CE'],
    executables: [],
  },
  {
    name: 'Prime Video',
    hosts: ['primevideo.com'],
    packages: ['AmazonVideo.PrimeVideo'],
    executables: [],
  },
  {
    name: 'HBO Max',
    hosts: ['hbomax.com', 'max.com'],
    packages: [],
    executables: [],
  },
];
