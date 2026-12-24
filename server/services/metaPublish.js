/* ─────────────────────────────────────────────────────────────
   Facebook Page + Instagram-д пост нийтлэх, коммент хариулах, статистик.

   META_PAGE_ACCESS_TOKEN — Page token. Шаардлагатай эрх:
     pages_manage_posts, instagram_content_publish (пост),
     pages_manage_engagement, instagram_manage_comments (коммент хариулах)
───────────────────────────────────────────────────────────── */

const GRAPH = 'https://graph.facebook.com/v21.0'

function token() {
  const t = (process.env.META_PAGE_ACCESS_TOKEN || '').trim()
  if (!t) throw new Error('META_PAGE_ACCESS_TOKEN тохируулаагүй байна')
  return t
}

export async function graph(path, { method = 'GET', params = {} } = {}) {
  const qs = new URLSearchParams({ ...params, access_token: token() })
  const url = `${GRAPH}/${path.replace(/^\//, '')}`
  const res = await fetch(method === 'GET' ? `${url}?${qs}` : url, {
    method,
    headers: method === 'GET' ? {} : { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: method === 'GET' ? undefined : qs,
    signal: AbortSignal.timeout(20000),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok || data.error) {
    const e = data.error || {}
    const err = new Error(`Graph ${path}: ${e.message || res.status}`)
    err.code = e.code
    err.subcode = e.error_subcode
    throw err
  }
  return data
}

let idsCache = null

/* Token-оос Page ID болон холбогдсон Instagram account ID-г олно (cache) */
export async function accountIds() {
  if (idsCache) return idsCache
  const me = await graph('me', { params: { fields: 'id,name,instagram_business_account' } })
  idsCache = { pageId: me.id, igId: me.instagram_business_account?.id || '' }
  return idsCache
}
export const _resetIdsCache = () => (idsCache = null)

/* Instagram зөвхөн JPEG, 4:5–1.91:1 харьцаа хүлээн авдаг тул
   зургийг images.weserv.nl-ээр 1080×1350 JPEG болгоно. */
export function instagramImageUrl(src) {
  const u = new URLSearchParams({ url: src, w: '1080', h: '1350', fit: 'cover', output: 'jpg', q: '90' })
  return `https://images.weserv.nl/?${u}`
}

export async function publishFacebook(imageUrl, caption) {
  const { pageId } = await accountIds()
  const r = await graph(`${pageId}/photos`, { method: 'POST', params: { url: imageUrl, caption } })
  return r.post_id || r.id
}

/* Олон зурагтай Facebook пост: зургуудыг нийтлэхгүйгээр оруулаад нэг постод хавсаргана */
export async function publishFacebookCarousel(images, caption) {
  const { pageId } = await accountIds()
  const photos = await Promise.all(
    images.map((url) => graph(`${pageId}/photos`, { method: 'POST', params: { url, published: 'false' } }))
  )
  const params = { message: caption }
  photos.forEach((p, i) => (params[`attached_media[${i}]`] = JSON.stringify({ media_fbid: p.id })))
  const r = await graph(`${pageId}/feed`, { method: 'POST', params })
  return r.id
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

export async function publishInstagram(imageUrl, caption) {
  const { igId } = await accountIds()
  if (!igId) throw new Error('Page-д Instagram account холбогдоогүй байна')
  const container = await graph(`${igId}/media`, {
    method: 'POST',
    params: { image_url: instagramImageUrl(imageUrl), caption },
  })
  return publishContainer(igId, container.id)
}

/* Instagram carousel (2–10 зураг) */
export async function publishInstagramCarousel(images, caption) {
  const { igId } = await accountIds()
  if (!igId) throw new Error('Page-д Instagram account холбогдоогүй байна')
  const children = await Promise.all(
    images.map((url) =>
      graph(`${igId}/media`, { method: 'POST', params: { image_url: instagramImageUrl(url), is_carousel_item: 'true' } })
    )
  )
  const container = await graph(`${igId}/media`, {
    method: 'POST',
    params: { media_type: 'CAROUSEL', children: children.map((c) => c.id).join(','), caption },
  })
  return publishContainer(igId, container.id)
}

/* Контейнер бэлэн болтол хэдэн секунд шаардагдаж болно */
async function publishContainer(igId, creationId) {
  for (let i = 0; i < 5; i++) {
    try {
      const r = await graph(`${igId}/media_publish`, { method: 'POST', params: { creation_id: creationId } })
      return r.id
    } catch (e) {
      if (i === 4) throw e
      await sleep(3000)
    }
  }
}

/* Коммент хариулах — FB: /{comment}/comments, IG: /{comment}/replies */
export async function replyComment(channel, commentId, message) {
  const edge = channel === 'instagram' ? 'replies' : 'comments'
  const r = await graph(`${commentId}/${edge}`, { method: 'POST', params: { message } })
  return r.id
}

/* Постын like, коммент (тайланд) — алдаа гарвал 0 */
export async function postStats({ fbPostId, igMediaId }) {
  const out = { fbLikes: 0, fbComments: 0, igLikes: 0, igComments: 0 }
  await Promise.allSettled([
    fbPostId &&
      graph(fbPostId, { params: { fields: 'likes.summary(true).limit(0),comments.summary(true).limit(0)' } }).then(
        (d) => {
          out.fbLikes = d.likes?.summary?.total_count || 0
          out.fbComments = d.comments?.summary?.total_count || 0
        }
      ),
    igMediaId &&
      graph(igMediaId, { params: { fields: 'like_count,comments_count' } }).then((d) => {
        out.igLikes = d.like_count || 0
        out.igComments = d.comments_count || 0
      }),
  ])
  return out
}
