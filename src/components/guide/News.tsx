import {
  ArrowRightIcon,
  BookOpenIcon,
  CheckIcon,
  ChevronRightIcon,
  ExternalLinkIcon,
  StarIcon,
} from '@heroicons/react/outline'
import {
  Announcement,
  newsTypes,
  NewsTarget,
} from '../../constants/announcements'
import { WORD_DEFINITIONS } from '../../constants/wordDefinitions'
import type { News } from '../../lib/news'
import { track } from '../../lib/analytics'
import { formatPuzzleDay } from '../../lib/puzzleDate'
import { solution } from '../../lib/words'
import { Tiles } from './Guide'
import book from './art/book.svg'
import trophy from './art/trophy.svg'
import letter from './art/letter.svg'
import newYear from './art/newYear.svg'
import './News.css'

const art = { book, trophy, letter, newYear }
const sample = solution === 'ǄEZVA' ? 'MELEM' : 'ǄEZVA'
function Illustration({
  post,
  compact = false,
}: {
  post: Announcement
  compact?: boolean
}) {
  const { illustration } = post
  if (!illustration) return null
  if (illustration === 'dictionary')
    return (
      <span className="news-sample">
        {!compact && (
          <>
            <span className="news-category">
              <BookOpenIcon aria-hidden="true" />
              Primjer iz rječnika
            </span>
            <StarIcon
              aria-hidden="true"
              className="absolute top-3 right-3 h-5 w-5 fill-amber-400 text-amber-700 dark:text-amber-300"
            />
          </>
        )}
        <Tiles word={sample} correct />
        {!compact && <span>{WORD_DEFINITIONS[sample.toLowerCase()].def}</span>}
      </span>
    )
  return (
    <img
      className={`news-art ${illustration}`}
      src={art[illustration]}
      alt=""
    />
  )
}

type FeedProps = { news: News; open: (post: Announcement) => void }
export function Feed({ news, open }: FeedProps) {
  const { posts, featured, unread, markRead } = news
  if (!posts.length) return <p className="py-6 text-sm">Još nema objava.</p>
  const first = featured ?? posts[0]
  const rest = posts.filter((p) => p.id !== first.id)
  return (
    <div className="news-feed">
      <div className="flex justify-between items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
        <span>{formatPuzzleDay(first.publishedAt)}</span>
        {unread.size ? (
          <button
            type="button"
            className="news-action"
            onClick={() => {
              track('newsAction', { post: 'feed', target: 'markAll' })
              markRead(Array.from(unread))
            }}
          >
            Označi sve kao pročitano
          </button>
        ) : (
          <span role="status" className="py-3">
            Sve je pročitano
          </span>
        )}
      </div>
      <button
        className="news-feature"
        type="button"
        onClick={() => open(first)}
      >
        <span className="news-category">
          {first.icon} {newsTypes[first.type]}
          {unread.has(first.id) && <span className="news-new">Novo</span>}
        </span>
        <Illustration post={first} compact />
        <strong className="block text-lg mt-2 leading-tight">
          {first.title}
        </strong>
        <span className="block mt-1 text-[13px] text-slate-600 dark:text-slate-300">
          {first.message}
        </span>
        <span className="news-action mt-2">
          Pročitaj više{' '}
          <ArrowRightIcon aria-hidden="true" className="w-4 h-4" />
        </span>
      </button>
      {!!rest.length && (
        <h3 className="text-[11px] font-bold uppercase tracking-widest mt-4 text-slate-600 dark:text-slate-300">
          Ranije objave
        </h3>
      )}
      {rest.map((post) => (
        <button
          type="button"
          className="news-row"
          onClick={() => open(post)}
          key={post.id}
        >
          <span
            aria-hidden="true"
            className={`news-icon ${post.illustration || ''}`}
          >
            {post.icon}
          </span>
          <span className="flex-1">
            <strong className="block text-sm">
              {post.title}
              {unread.has(post.id) && (
                <>
                  <span className="news-dot" />
                  <span className="sr-only">, nepročitano</span>
                </>
              )}
            </strong>
            <time
              className="text-xs text-slate-600 dark:text-slate-300"
              dateTime={post.publishedAt}
            >
              {formatPuzzleDay(post.publishedAt)}
            </time>
          </span>
          <ChevronRightIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
        </button>
      ))}
    </div>
  )
}

type ArticleProps = {
  post: Announcement
  onAction: (target: NewsTarget | 'news' | 'external') => void
  dismiss: () => void
  popup: boolean
}
export function Article({ post, onAction, dismiss, popup }: ArticleProps) {
  const { action, illustration } = post
  return (
    <article className="news-article">
      {illustration !== 'dictionary' && <Illustration post={post} />}
      <div className="flex items-center flex-wrap gap-2 text-xs text-slate-600 dark:text-slate-300">
        <span className="news-category">{newsTypes[post.type]}</span>
        <time dateTime={post.publishedAt}>
          {formatPuzzleDay(post.publishedAt)}
        </time>
      </div>
      <h3>
        {!illustration && <span aria-hidden="true">{post.icon} </span>}
        {post.title}
      </h3>
      <p>{post.message}</p>
      {illustration === 'dictionary' && <Illustration post={post} />}
      {post.changes && (
        <ul>
          {post.changes.map((change) => (
            <li key={change}>
              <CheckIcon
                aria-hidden="true"
                className="w-5 h-5 text-green-700 dark:text-green-300 shrink-0"
              />
              {change}
            </li>
          ))}
        </ul>
      )}
      {post.details && <p>{post.details}</p>}
      {post.signature && <p className="news-signature">— {post.signature}</p>}
      {action ? (
        'target' in action ? (
          <button
            className="guide-primary mt-2"
            type="button"
            onClick={() => onAction(action.target)}
          >
            {action.label} <ArrowRightIcon aria-hidden="true" />
          </button>
        ) : (
          <a
            className="guide-primary mt-2"
            href={action.url}
            onClick={() => onAction('external')}
            target="_blank"
            rel="noopener noreferrer"
          >
            {action.label}
            <ExternalLinkIcon aria-hidden="true" />
          </a>
        )
      ) : (
        <button type="button" className="guide-primary mt-2" onClick={dismiss}>
          {popup ? 'U redu' : 'Sve novosti'}
        </button>
      )}
      {popup && action && (
        <button type="button" className="guide-link" onClick={dismiss}>
          Možda kasnije
        </button>
      )}
    </article>
  )
}
