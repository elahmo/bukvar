import { useState } from 'react'
import { ChevronLeftIcon } from '@heroicons/react/outline'
import type { Announcement, NewsTarget } from '../../constants/announcements'
import type { News } from '../../lib/news'
import { track } from '../../lib/analytics'
import { Guide, Instructions, usePageFocus } from '../guide/Guide'
import { Article, Feed } from '../guide/News'
import { BaseModal } from './BaseModal'

type Props = {
  news: News
  initial: 'onboarding' | 'help' | 'popup'
  handleClose: () => void
  onFinish: (timed: boolean) => void
  navigate: (target: NewsTarget | 'about') => void
}

type Page = 'onboarding' | 'help' | 'feed' | 'replay' | Announcement

export const InfoModal = ({
  news,
  initial,
  handleClose,
  onFinish,
  navigate,
}: Props) => {
  const [page, setPage] = useState<Page>(
    initial === 'popup' ? news.popup ?? 'feed' : initial
  )
  const article = typeof page === 'object' ? page : null
  const popup = initial === 'popup' && article === news.popup
  const guide = page === 'onboarding' || page === 'replay'
  const focus = usePageFocus(article?.id ?? String(page))
  const back = () => setPage('feed')
  function openFeed(source: 'popup' | 'tab') {
    if (page === 'feed') return
    track('newsOpen', { source })
    news.acknowledgeInvitation()
    setPage('feed')
  }
  function close() {
    if (popup && article)
      track('newsAction', { post: article.id, target: 'dismiss' })
    handleClose()
  }
  function read(post: Announcement) {
    track('newsArticle', { post: post.id })
    news.markRead([post.id])
    setPage(post)
  }
  return (
    <BaseModal
      isOpen
      title={
        guide
          ? 'Vježba'
          : article
          ? popup
            ? article.title
            : 'Novosti'
          : 'Bukvar'
      }
      hideTitle={guide || popup}
      dismissible={!guide}
      handleClose={close}
    >
      {guide ? (
        <Guide
          replay={page === 'replay'}
          finish={page === 'onboarding' ? onFinish : () => setPage('help')}
        />
      ) : (
        <div ref={focus} tabIndex={-1} className="news-page">
          {article ? (
            <>
              {!popup && (
                <button
                  type="button"
                  className="absolute left-1.5 top-1.5 rounded-full p-2.5"
                  onClick={back}
                  aria-label="Nazad na novosti"
                >
                  <ChevronLeftIcon className="w-6 h-6" aria-hidden="true" />
                </button>
              )}
              <div className={popup ? 'pt-5' : ''}>
                <Article
                  post={article}
                  onAction={(target) => {
                    track('newsAction', { post: article.id, target })
                    if (target === 'news') openFeed('popup')
                    else if (target !== 'external') navigate(target)
                  }}
                  popup={popup}
                  dismiss={popup ? close : back}
                />
              </div>
            </>
          ) : (
            <>
              <div className="news-tabs" role="group" aria-label="Informacije">
                <button
                  type="button"
                  aria-pressed={page === 'help'}
                  onClick={() => setPage('help')}
                >
                  Kako igrati?
                </button>
                <button
                  type="button"
                  aria-pressed={page === 'feed'}
                  onClick={() => openFeed('tab')}
                >
                  Novosti
                  {news.unread.size > 0 && (
                    <>
                      <span className="news-dot" />
                      <span className="sr-only">, ima nepročitanih objava</span>
                    </>
                  )}
                </button>
              </div>
              {page === 'help' ? (
                <Instructions
                  replay={() => setPage('replay')}
                  about={() => navigate('about')}
                />
              ) : (
                <Feed news={news} open={read} />
              )}
            </>
          )}
        </div>
      )}
    </BaseModal>
  )
}
