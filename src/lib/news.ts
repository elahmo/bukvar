import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Announcement,
  announcements,
  womensDay,
} from '../constants/announcements'
import { storage } from './storage'

const readKey = 'newsRead'
export function publishedNews(day: string, posts = announcements) {
  return [...posts, womensDay(day.slice(0, 4))]
    .filter(
      (post) =>
        !post.draft &&
        post.publishedAt <= day &&
        (!post.expiresAt || day <= post.expiresAt)
    )
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
}

// Don't list a link to the feed inside the feed itself.
function invitesToFeed(post: Announcement) {
  return post.action && 'target' in post.action && post.action.target === 'news'
}

// Read IDs also serve as popup receipts. Old archive entries stay available
// without making a returning player clear years of notification dots.
export function unreadNews(
  posts: Announcement[],
  read: ReadonlySet<string>,
  day: string
) {
  const cutoff = Date.parse(day) - 30 * 86400000
  return new Set(
    posts
      .filter(
        (post) =>
          !invitesToFeed(post) &&
          Date.parse(post.publishedAt) >= cutoff &&
          !read.has(post.id)
      )
      .map((post) => post.id)
  )
}

export function featuredNews(posts: Announcement[], day: string) {
  return posts.find((post) => post.featuredUntil && day <= post.featuredUntil)
}

function loadRead(): Set<string> {
  const raw = storage.getItem(readKey)
  if (raw !== null) {
    try {
      const ids: unknown = JSON.parse(raw)
      if (Array.isArray(ids))
        return new Set(ids.filter((id) => typeof id === 'string'))
    } catch {
      /* Preserve malformed receipts before the next write. */
    }
    storage.preserve(readKey, raw)
  }
  return new Set()
}

export function useNews(day: string) {
  const [published] = useState(() => publishedNews(day))
  const posts = useMemo(
    () => published.filter((post) => !invitesToFeed(post)),
    [published]
  )
  const [read, setRead] = useState(loadRead)
  const unread = useMemo(() => unreadNews(posts, read, day), [posts, read, day])
  const promotion = featuredNews(published, day)
  const invitation =
    promotion && invitesToFeed(promotion) ? promotion : undefined
  const featured = invitation ? undefined : promotion
  // Only choose on entry. Updating receipts must not close a visible article
  // or automatically promote another one during the same visit.
  const [popup] = useState(() => {
    if (!promotion || read.has(promotion.id)) return undefined
    return (invitation ? unread.size > 0 : unread.has(promotion.id))
      ? promotion
      : undefined
  })
  const popupRead = !!popup && read.has(popup.id)

  const markRead = useCallback((ids: string[]) => {
    const next = loadRead()
    ids.forEach((id) => next.add(id))
    storage.setItem(readKey, JSON.stringify(Array.from(next)))
    setRead(next)
  }, [])
  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key === readKey || event.key === null) setRead(loadRead())
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])

  // Someone who already found the tab doesn't need directions next visit.
  function acknowledgeInvitation() {
    if (invitation && !read.has(invitation.id)) markRead([invitation.id])
  }
  return {
    posts,
    unread,
    featured,
    popup,
    popupRead,
    markRead,
    acknowledgeInvitation,
  }
}

export type News = ReturnType<typeof useNews>
