/**
 * Cloudflare Worker (plan gratuit) pour générer :
 * 1) POST /ice -> Identifiants TURN temporaires Cloudflare Realtime (1 000 Go gratuits/mois)
 * 2) POST /sfu -> Création de session de groupe Cloudflare Realtime SFU (3+ participants)
 *
 * Variables secrètes à ajouter via `wrangler secret put` :
 * - CF_TURN_KEY_ID, CF_TURN_API_TOKEN
 * - CF_SFU_APP_ID, CF_SFU_APP_SECRET (pour les appels de groupe)
 */

export interface Env {
  CF_TURN_KEY_ID: string;
  CF_TURN_API_TOKEN: string;
  CF_SFU_APP_ID?: string;
  CF_SFU_APP_SECRET?: string;
}

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === 'OPTIONS') return new Response(null, { headers: CORS });
    const url = new URL(request.url);

    if (url.pathname === '/ice' && request.method === 'POST') {
      const resp = await fetch(
        `https://rtc.live.cloudflare.com/v1/turn/keys/${env.CF_TURN_KEY_ID}/credentials/generate-ice-servers`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${env.CF_TURN_API_TOKEN}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ ttl: 3600 }),
        }
      );
      const body = await resp.text();
      return new Response(body, {
        status: resp.status,
        headers: { ...CORS, 'Content-Type': 'application/json' },
      });
    }

    if (url.pathname === '/sfu' && request.method === 'POST' && env.CF_SFU_APP_ID && env.CF_SFU_APP_SECRET) {
      const resp = await fetch(
        `https://rtc.live.cloudflare.com/v1/apps/${env.CF_SFU_APP_ID}/sessions/new`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${env.CF_SFU_APP_SECRET}` },
        }
      );
      const body = await resp.text();
      return new Response(body, {
        status: resp.status,
        headers: { ...CORS, 'Content-Type': 'application/json' },
      });
    }

    return new Response('Not Found', { status: 404, headers: CORS });
  },
};
