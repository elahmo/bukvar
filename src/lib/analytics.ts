import Plausible from 'plausible-tracker'
import type { NewsTarget } from '../constants/announcements'

export const plausible = Plausible({
  domain: 'elahmo.github.io',
  apiHost: 'https://plausible.novalic.xyz',
})

// Stable goal names and low-cardinality properties. Only editorial post IDs,
// never user text, dictionary entries, results or saved preferences.
export type FeatureSource =
  | 'header'
  | 'board'
  | 'stats'
  | 'news'
  | 'help'
  | 'gift'
type Events = {
  newsPopup: { post: string }
  newsOpen: { source: 'popup' | 'tab' }
  newsArticle: { post: string }
  newsAction: {
    post: string
    target: NewsTarget | 'news' | 'external' | 'dismiss' | 'markAll'
  }
  guideStep: {
    source: 'onboarding' | 'replay'
    step: 'welcome' | 'example' | 'practice' | 'won' | 'skipped' | 'play'
  }
  featureOpen: {
    feature: NewsTarget | 'help' | 'stats' | 'about'
    source: FeatureSource
  }
  featureUse:
    | {
        feature: 'dictionary'
        action:
          | 'search'
          | 'detail'
          | 'shuffle'
          | 'favorite'
          | 'unfavorite'
          | 'filter'
      }
    | { feature: 'trophies'; action: 'pin' | 'unpin' | 'category' }
    | { feature: 'calendar'; action: 'browse' }
  resultAction: {
    action: 'copy' | 'share'
    clipboard: 'copied' | 'unavailable'
    native: 'shared' | 'cancelled' | 'failed' | 'unused'
  }
}

export function track<K extends keyof Events>(name: K, props: Events[K]) {
  try {
    plausible.trackEvent(name, { props })
  } catch {
    // Blocked analytics must never prevent navigation, sharing or play.
  }
}
