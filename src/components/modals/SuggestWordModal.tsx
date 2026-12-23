import { BaseModal } from './BaseModal'
import { useState } from 'react'
import { isWordPresent } from '../../lib/words'

type Props = {
  isOpen: boolean
  handleClose: () => void
}

export const SuggestWordModal = ({ isOpen, handleClose }: Props) => {
  const [word, setWord] = useState('')

  const handleSubmit = () => {
    const apiUrl = 'https://forms.novalic.xyz/words'

    if (isWordPresent(word)) {
      alert('Riječ već postoji!')
      return
    }

    fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ value: word }),
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Request failed with status ${response.status}`)
        }
        alert('Riječ je uspješno poslana!')
        setWord('')
      })
      .catch(() => {
        alert('Desio se problemčić, pokušaj kasnije!')
      })
  }

  return (
    <BaseModal
      title="Predloži novu riječ"
      isOpen={isOpen}
      handleClose={handleClose}
    >
      <p className="text-sm text-left text-gray-500 dark:text-gray-300">
        Ukoliko želiš da predložiš novu riječ koja će se pojaviti u igri, ispuni
        polje ispod i ukoliko je riječ ispravna, a trenutno nije na listi,
        pojaviće se na listi riječi uskoro.
      </p>

      <p className="text-md text-left text-gray-500 dark:text-gray-300">
        Tehnički problemi su ispravljeni, ovo opet radi!
      </p>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          handleSubmit()
        }}
        className="mt-4 w-full flex"
      >
        <input
          type="text"
          aria-label="Unesi novu riječ"
          placeholder="Unesi novu riječ"
          value={word}
          onChange={(e) => setWord(e.target.value)}
          className="w-full min-w-0 p-2 border border-gray-500 rounded text-gray-900"
          pattern="[a-zA-ZčćžšđČĆŽŠĐ]+"
          minLength={5}
          maxLength={7}
        />
        <button
          type="submit"
          className="ml-2 bg-blue-700 text-white p-2 rounded hover:bg-blue-800"
        >
          Pošalji
        </button>
      </form>
    </BaseModal>
  )
}
