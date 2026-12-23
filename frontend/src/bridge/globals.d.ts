import type { MenuApi } from '@shared/api';
import type { BuddyApi } from '@shared/buddy';

declare global {
  interface Window {
    readonly buddyApi: BuddyApi;
    readonly menuApi: MenuApi;
  }
}
