// Local dates, inclusive. Use a new, permanent ID for each post. The default
// is feed-only; featuredUntil adds a one-time popup, expiresAt retires a post.
// Preview locally: npm start, then append ?preview=novosti to the URL.
// A draft here is hidden but bundled. Keep unpublished personal messages in
// the development-only NewsPreview module until they're ready for release.
export type NewsTarget =
  | 'dictionary'
  | 'trophies'
  | 'calendar'
  | 'settings'
  | 'suggest'
export const newsTypes = {
  feature: 'Nova mogućnost',
  improvements: 'Poboljšanja',
  celebration: 'Čestitka',
  letter: 'Pismo',
  announcement: 'Obavijest',
  recommendation: 'Preporuka',
}
export type Announcement = {
  id: string
  type: keyof typeof newsTypes
  publishedAt: string
  draft?: boolean
  featuredUntil?: string
  expiresAt?: string
  icon: string
  title: string
  message: string
  details?: string
  illustration?: 'dictionary' | 'trophy' | 'letter' | 'newYear' | 'book'
  changes?: string[]
  signature?: string
  action?:
    | { label: string; target: NewsTarget | 'news' }
    | { label: string; url: `https://${string}` }
}

export const announcements: Announcement[] = [
  {
    id: 'nova-2027',
    type: 'celebration',
    icon: '🎆',
    publishedAt: '2027-01-01',
    featuredUntil: '2027-01-01',
    expiresAt: '2027-01-02',
    title: 'Sretna Nova 2027. godina!',
    illustration: 'newYear',
    message:
      'Neka ti nova godina donese mnogo zdravlja, lijepih riječi i barem jedan pogodak iz prve!',
    details: 'Hvala ti što igraš Bukvar. 💙',
  },
  // A link to the feed is a one-time invitation, not an article in that feed.
  {
    id: 'novosti-2026',
    type: 'announcement',
    icon: '📖',
    publishedAt: '2026-12-28',
    featuredUntil: '2026-12-31',
    expiresAt: '2026-12-31',
    title: 'Šta je novo u Bukvaru?',
    illustration: 'book',
    message:
      'Sada možeš sačuvati omiljene riječi u svom rječniku, osvajati trofeje i pratiti svoje igre u kalendaru.',
    details:
      'Za ove i buduće novosti dodirni znak ⓘ iznad ploče i odaberi „Novosti“.',
    action: { label: 'Pogledaj novosti', target: 'news' },
  },
  {
    id: 'moj-rjecnik',
    type: 'feature',
    icon: '📖',
    publishedAt: '2026-12-27',
    title: 'Moj rječnik je tu!',
    illustration: 'dictionary',
    message:
      'Pronađi značenja riječi iz završenih igara i sačuvaj svoje omiljene riječi.',
    details:
      'Pretraži zbirku po riječi ili značenju. Zvjezdicom označi riječi koje želiš zapamtiti. U rječniku su igre za koje je na ovom uređaju sačuvan datum.',
    action: { label: 'Otvori moj rječnik', target: 'dictionary' },
  },
  {
    id: 'decembar-2026',
    type: 'improvements',
    icon: '✨',
    publishedAt: '2026-12-27',
    title: 'Lakše igranje na mobitelu',
    message: 'Nekoliko malih promjena za ugodniju igru:',
    changes: [
      'Ploča i tastatura sada bolje stanu na male ekrane.',
      'U postavkama možeš povećati tipke, pojačati kontrast ili smanjiti kretanje.',
      'Rezultat možeš kopirati ili podijeliti direktno iz statistike.',
      'Igra će te upozoriti ako ne može sačuvati podatke.',
    ],
    action: { label: 'Otvori postavke', target: 'settings' },
  },
  {
    id: 'trofeji',
    type: 'feature',
    icon: '🏆',
    publishedAt: '2026-12-23',
    title: 'Trofeji su stigli!',
    illustration: 'trophy',
    message:
      'Pogodak iz prve, niz pobjeda ili riječ s dvoslovom? Svaki od tih trenutaka može ti donijeti trofej.',
    details:
      'Čekaju te 24 trofeja. Pogledaj zbirku u statistici i istakni omiljeni trofej.',
    action: { label: 'Pogledaj trofeje', target: 'trophies' },
  },
  {
    id: 'kalendar',
    type: 'feature',
    icon: '🗓️',
    publishedAt: '2026-12-23',
    title: 'Kalendar aktivnosti',
    message:
      'U statistici sada možeš prelistati mjesece i pogledati svoje pobjede i poraze.',
    details:
      'Kalendar prikazuje rezultate otkako ih je ovaj uređaj počeo bilježiti po datumima.',
    action: { label: 'Otvori kalendar', target: 'calendar' },
  },
  {
    id: 'zbirka-2026',
    type: 'announcement',
    icon: '📚',
    publishedAt: '2026-06-29',
    title: 'Osvježili smo zbirku riječi',
    message:
      'Dodali smo mnogo novih riječi i uklonili neke sporne. Zbog promjene redoslijeda neke riječi se mogu ponoviti.',
    details: 'Imaš prijedlog? Pošalji nam riječ od pet slova.',
    action: { label: 'Predloži riječ', target: 'suggest' },
  },
  {
    id: 'pravopis',
    type: 'recommendation',
    icon: '✍️',
    publishedAt: '2024-09-08',
    title: 'Upoznaj Pravopis',
    message:
      'Piše li se odvojeno ili sastavljeno? Kad se dvoumiš kako se neka riječ piše, provjeri je na Pravopisu.',
    details: 'Pravopis se otvara u novoj kartici.',
    action: { label: 'Otvori Pravopis', url: 'https://pravopis.novalic.xyz' },
  },
]

// Keep the existing annual greeting, with a separate read receipt each year.
export function womensDay(year: string): Announcement {
  const date = `${year}-03-08`
  return {
    id: `dan-zena-${year}`,
    type: 'celebration',
    icon: '🌹',
    publishedAt: date,
    featuredUntil: date,
    expiresAt: date,
    title: 'Sretan Dan žena!',
    illustration: 'letter',
    message:
      'Svim ženama koje igraju Bukvar želimo sretan Međunarodni dan žena!',
    details: 'Hvala vam što dijelite svoje riječi, znanje i vrijeme s nama. 🌹',
  }
}
