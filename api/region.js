// Returns the visitor's country from Vercel's edge geolocation header.
// Used only to pick India or international pricing. Nothing is stored.
export const config = { runtime: 'edge' };

export default function handler(request) {
  const country = request.headers.get('x-vercel-ip-country') || '';
  return new Response(JSON.stringify({ country }), {
    headers: { 'content-type': 'application/json', 'cache-control': 'private, no-store' },
  });
}
