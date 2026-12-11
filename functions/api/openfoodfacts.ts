const OFF_BASE = 'https://world.openfoodfacts.org'
const USER_AGENT = 'NutriBalance/0.1.0 (https://github.com/NeroNew/inuslinapp)'

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'public, max-age=300',
      'access-control-allow-origin': '*',
      'access-control-allow-methods': 'GET, OPTIONS',
      'access-control-allow-headers': 'Content-Type',
    },
  })
}

export const onRequest: PagesFunction = async ({ request }) => {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: {
    'access-control-allow-origin': '*',
    'access-control-allow-methods': 'GET, OPTIONS',
    'access-control-allow-headers': 'Content-Type',
  }})
  if (request.method !== 'GET') return json({ error: 'Method not allowed' }, 405)
  const url = new URL(request.url)
  const barcode = (url.searchParams.get('barcode') ?? '').trim()
  const search = (url.searchParams.get('search') ?? '').trim()
  if ((!barcode && !search) || (barcode && search)) return json({ error: 'Bitte genau eine Barcode- oder Suchanfrage angeben.' }, 400)
  let target: URL
  if (barcode) {
    if (!/^\d{8,14}$/.test(barcode)) return json({ error: 'Der Barcode muss aus 8 bis 14 Ziffern bestehen.' }, 400)
    target = new URL(`${OFF_BASE}/api/v3.6/product/${encodeURIComponent(barcode)}.json`)
    target.searchParams.set('fields', 'code,product_name,product_name_de,brands,nutriments,quantity,image_front_url,image_url,ingredients_text,ingredients_text_de,lang')
  } else {
    if (search.length < 2 || search.length > 80) return json({ error: 'Bitte gib mindestens 2 und höchstens 80 Zeichen ein.' }, 400)
    target = new URL(`${OFF_BASE}/cgi/search.pl`)
    target.searchParams.set('search_terms', search)
    target.searchParams.set('search_simple', '1')
    target.searchParams.set('action', 'process')
    target.searchParams.set('json', '1')
    target.searchParams.set('page_size', '20')
    target.searchParams.set('fields', 'code,product_name,product_name_de,brands,nutriments,quantity,image_front_url,image_url')
  }
  try {
    const response = await fetch(target.toString(), { headers: { 'User-Agent': USER_AGENT, 'Accept': 'application/json' } })
    if (!response.ok) return json({ error: response.status === 503 ? 'Open Food Facts ist gerade ausgelastet. Bitte versuche es später erneut.' : `Open Food Facts antwortet mit HTTP ${response.status}.` }, response.status === 503 ? 503 : 502)
    const data = await response.json()
    return json(data, 200)
  } catch {
    return json({ error: 'Open Food Facts ist momentan nicht erreichbar.' }, 502)
  }
}
