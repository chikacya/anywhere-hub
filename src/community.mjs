export async function communityCatalog(fetcher, url) {
  try {
    const response = await fetcher(url, { headers: { accept: 'application/json' } });
    if (!response.ok) throw Error('Catalog unavailable');
    const catalog = await response.json();
    if (catalog?.version !== 1 || !Array.isArray(catalog.plugins)) throw Error('Invalid catalog');
    return Response.json(catalog, { headers: { 'cache-control': 'public, max-age=60' } });
  } catch {
    return Response.json({ error: 'Community catalog unavailable' }, { status: 503, headers: { 'cache-control': 'no-store' } });
  }
}
