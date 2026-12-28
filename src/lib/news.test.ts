import { announcements } from '../constants/announcements'
import { practiceWords } from '../components/guide/Guide'
import { featuredNews, publishedNews, unreadNews } from './news'

test('publication dates are inclusive, special greetings expire, and drafts never appear', () => {
  const ids = (day: string) => publishedNews(day).map((post) => post.id)
  expect(ids('2026-12-26')).not.toContain('moj-rjecnik')
  expect(ids('2026-12-27')).toContain('moj-rjecnik')
  expect(ids('2026-12-31')).not.toContain('nova-2027')
  expect(ids('2027-01-01')).toContain('nova-2027')
  expect(ids('2027-01-02')).toContain('nova-2027')
  expect(ids('2027-01-03')).not.toContain('nova-2027')
  expect(ids('2027-03-08')[0]).toBe('dan-zena-2027')
  expect(ids('2027-03-09')).not.toContain('dan-zena-2027')
  expect(ids('2028-03-08')[0]).toBe('dan-zena-2028')
  expect(
    publishedNews('2027-12-31', [{ ...announcements[1], draft: true }])
  ).toEqual([])
})

test('only the newest eligible feature is promoted and the archive stays quiet', () => {
  const day = '2026-12-31'
  const posts = publishedNews(day)
  expect(
    featuredNews(publishedNews('2026-12-27'), '2026-12-27')
  ).toBeUndefined()
  expect(featuredNews(publishedNews('2026-12-28'), '2026-12-28')?.id).toBe(
    'novosti-2026'
  )
  expect(featuredNews(posts, day)?.id).toBe('novosti-2026')
  expect(publishedNews('2027-01-01').map((post) => post.id)).not.toContain(
    'novosti-2026'
  )
  expect(featuredNews(publishedNews('2027-01-01'), '2027-01-01')?.id).toBe(
    'nova-2027'
  )
  expect(
    featuredNews(publishedNews('2027-01-02'), '2027-01-02')
  ).toBeUndefined()
  expect(unreadNews(posts, new Set(['moj-rjecnik']), day)).toEqual(
    new Set(['decembar-2026', 'trofeji', 'kalendar'])
  )
  expect(unreadNews(posts, new Set(), '2027-06-01').size).toBe(0)
})

test('stable editorial IDs, valid windows and dated content', () => {
  expect(new Set(announcements.map((post) => post.id)).size).toBe(
    announcements.length
  )
  for (const post of announcements) {
    expect(new Date(post.publishedAt).toISOString().slice(0, 10)).toBe(
      post.publishedAt
    )
    if (post.expiresAt)
      expect(post.expiresAt >= (post.featuredUntil ?? post.publishedAt)).toBe(
        true
      )
    if (post.featuredUntil)
      expect(post.featuredUntil >= post.publishedAt).toBe(true)
  }
})

test.each(['BUKVA', 'BIǇKA', 'KUGLA', 'KǊIGA', 'MELEM'])(
  'tutorial never supplies the live answer: %s',
  (today) => {
    const { guess, answer } = practiceWords(today)
    expect([guess, answer]).not.toContain(today)
    expect(answer).toHaveLength(5)
    expect(guess).toHaveLength(5)
    expect(
      Array.from(guess, (letter, i) =>
        answer[i] === letter
          ? 'correct'
          : answer.includes(letter)
          ? 'present'
          : 'absent'
      )
    ).toEqual(['correct', 'absent', 'absent', 'present', 'correct'])
  }
)
