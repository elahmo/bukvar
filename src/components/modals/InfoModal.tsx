import { PlusCircleIcon } from '@heroicons/react/outline'
import { Cell } from '../grid/Cell'
import { BaseModal } from './BaseModal'

type Props = {
  isOpen: boolean
  handleClose: () => void
}

export const InfoModal = ({ isOpen, handleClose }: Props) => {
  return (
    <BaseModal title="Kako igrati?" isOpen={isOpen} handleClose={handleClose}>
      <p className="text-sm text-gray-700 dark:text-gray-200">
        Pogodi riječ od pet slova u šest pokušaja. DŽ, LJ i NJ zauzimaju po
        jedno polje. Nakon svakog pokušaja boje pokazuju gdje je koje slovo.
      </p>
      <div aria-hidden="true" className="flex justify-center mb-1 mt-4">
        <Cell value="P" status="correct" />
        <Cell value="A" />
        <Cell value="Ž" />
        <Cell value="Ǌ" />
        <Cell value="A" />
      </div>
      <p className="text-sm text-gray-500 dark:text-gray-300">
        ✓ Slovo P je na pravom mjestu.
      </p>

      <div aria-hidden="true" className="flex justify-center mb-1 mt-4">
        <Cell value="B" />
        <Cell value="I" />
        <Cell value="Ǉ" status="present" />
        <Cell value="K" />
        <Cell value="A" />
      </div>
      <p className="text-sm text-gray-500 dark:text-gray-300">
        • Slovo LJ je u riječi, ali na drugom mjestu.
      </p>

      <div aria-hidden="true" className="flex justify-center mb-1 mt-4">
        <Cell value="L" />
        <Cell value="O" />
        <Cell value="P" />
        <Cell value="T" status="absent" />
        <Cell value="A" />
      </div>
      <p className="text-sm text-gray-500 dark:text-gray-300">
        × Riječ ne sadrži slovo T.
      </p>
      <p className="text-sm text-gray-600 mt-4 dark:text-gray-300">
        Za oznake uz slova uključi visoki kontrast u postavkama.
      </p>
      <p className="text-sm text-gray-600 mt-2 dark:text-gray-300">
        Novu riječ možeš predložiti pomoću dugmeta{' '}
        <PlusCircleIcon aria-hidden="true" className="h-5 w-5 inline" />{' '}
        „Predloži novu riječ“.
      </p>
    </BaseModal>
  )
}
