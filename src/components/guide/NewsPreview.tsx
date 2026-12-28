import { useState } from 'react'
import {
  Announcement,
  announcements,
  womensDay,
} from '../../constants/announcements'
import { BaseModal } from '../modals/BaseModal'
import { Article } from './News'

// Development-only studio. It never mounts the game or writes read receipts.
const drafts: Announcement[] = [
  // Retired messages, kept as examples rather than scheduled again.
  {
    id: 'rodjendan-2025',
    draft: true,
    type: 'celebration',
    icon: '🎂',
    publishedAt: '2025-06-30',
    title: 'Čestitke! 🎂',
    message: 'Možeš Ahmetu poželjeti sretan rođendan i dobiti komad torte! 🍰',
    details: 'Pronašao si tajni rođendanski događaj! 🎊',
  },
  {
    id: 'porodica-2023',
    draft: true,
    type: 'letter',
    icon: '💌',
    publishedAt: '2023-04-17',
    title: 'Porodica je osnovna ćelija društva',
    illustration: 'letter',
    message:
      'Pokažite svojim najmilijima da ih cijenite, da ih podržavate i da se brinete o njima. Uspjehe slavite zajedno i uvijek budite tu jedni za druge.',
    details:
      'Kad dođe do nesuglasica, riješite ih na miran i pošten način. Ponekad se, čak i kad si u pravu, treba povući iz rasprave. Neka porodica uvijek bude vaša najvažnija podrška i sigurna luka.',
  },
]
const posts = [
  ...announcements,
  womensDay(String(new Date().getFullYear())),
  ...drafts,
]
export function NewsPreview() {
  const [selected, setSelected] = useState('')
  const [destination, setDestination] = useState('')
  const post = posts.find((p) => p.id === selected)
  const close = () => setSelected('')
  return (
    <main className="max-w-sm p-5 mx-auto text-gray-900 dark:text-white">
      <h1 className="font-bold text-lg mb-4">Pregled objava</h1>
      <button
        className="guide-secondary"
        onClick={() => document.documentElement.classList.toggle('dark')}
      >
        Promijeni temu
      </button>
      <p role="status">{destination}</p>
      {posts.map((p) => (
        <button
          type="button"
          className="news-row"
          key={p.id}
          onClick={() => {
            setSelected(p.id)
            setDestination('')
          }}
        >
          {p.icon} {p.title} {p.draft ? '(nacrt)' : ''}
        </button>
      ))}
      {post && (
        <BaseModal isOpen title="Pregled objave" handleClose={close}>
          <Article
            post={post}
            popup
            dismiss={close}
            onAction={(target) => {
              setDestination(`Odredište: ${target}`)
              close()
            }}
          />
        </BaseModal>
      )}
    </main>
  )
}
