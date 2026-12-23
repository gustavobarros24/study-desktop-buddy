import { protocol } from 'electron';
import { EMBLEM_SCHEME, type SettingsStore } from './store';

const notFound = (): Response => new Response(null, { status: 404 });

export function serveEmblem(settings: SettingsStore): void {
  protocol.handle(EMBLEM_SCHEME, async ({ url }) => {
    try {
      const png = await settings.readEmblem(url);
      return png ? new Response(png, { headers: { 'content-type': 'image/png' } }) : notFound();
    } catch (error) {
      console.error('The image could not be read', error);
      return notFound();
    }
  });
}
