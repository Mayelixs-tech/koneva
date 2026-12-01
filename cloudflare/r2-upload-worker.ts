/**
 * Cloudflare Worker minimal (plan gratuit) pour téléverser les médias Koneva dans R2.
 * Liaison R2 à configurer dans wrangler.toml : binding = "KONEVA_BUCKET"
 * Variable d'environnement : PUBLIC_BASE_URL = "https://media.votre-domaine.com"
 */

export interface Env {
  KONEVA_BUCKET: R2Bucket;
  PUBLIC_BASE_URL: string;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'PUT, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        },
      });
    }

    if (request.method !== 'PUT') {
      return new Response('Method Not Allowed', { status: 405 });
    }

    const url = new URL(request.url);
    const key = url.searchParams.get('key');
    if (!key || key.includes('..')) {
      return new Response('Invalid key', { status: 400 });
    }

    const contentType = request.headers.get('Content-Type') || 'application/octet-stream';
    await env.KONEVA_BUCKET.put(key, request.body, {
      httpMetadata: { contentType },
    });

    const publicUrl = `${env.PUBLIC_BASE_URL.replace(/\/$/, '')}/${key}`;
    return new Response(JSON.stringify({ ok: true, key, publicUrl }), {
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
    });
  },
};
