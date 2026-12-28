import { BaseModal } from './BaseModal'

type Props = {
  isOpen: boolean
  handleClose: () => void
}

export const AboutModal = ({ isOpen, handleClose }: Props) => {
  return (
    <BaseModal title="O igri" isOpen={isOpen} handleClose={handleClose}>
      <p className="text-sm text-gray-600 dark:text-gray-300">
        Ovo je verzija popularne igre na bosanskom jeziku. Više informacija o
        igri na{' '}
        <a
          href="https://novalic.xyz/projects/#bukvar"
          className="underline font-bold"
        >
          ovoj adresi
        </a>
        . Ukoliko želiš pomoći, javi se autoru ili pogledaj izvorni kod{' '}
        <a
          href="https://github.com/elahmo/bukvar"
          className="underline font-bold"
        >
          ovdje
        </a>
        . <br />
        <br />
        Nova riječ svaki dan!
      </p>
      <details className="mt-4 border-t border-slate-200 pt-2 text-left text-sm text-slate-700 dark:border-slate-600 dark:text-slate-200">
        <summary className="cursor-pointer py-3 font-semibold text-blue-800 dark:text-blue-200">
          Bukvar na početnom ekranu
        </summary>
        <div className="space-y-3 pb-2">
          <p>
            <strong>iPhone i iPad:</strong> U Safariju odaberi „Podijeli“, zatim
            „Dodaj na početni ekran“. Ako se pojavi opcija „Otvori kao
            web-aplikaciju“, uključi je.
          </p>
          <p>
            <strong>Android:</strong> U meniju preglednika odaberi „Dodaj na
            početni ekran“ ili „Instaliraj aplikaciju“.
          </p>
          <p>
            Prvi put otvori Bukvar s početnog ekrana dok imaš internet. Nakon
            što se igra sačuva na uređaju, možeš igrati i bez interneta.
          </p>
          <p>
            Na nekim uređajima aplikacija i preglednik čuvaju statistiku
            odvojeno. Za prijenos rezultata u pregledniku otvori „Postavke“ →
            „Moji podaci“ → „Sačuvaj podatke“. U aplikaciji na istom mjestu
            odaberi „Vrati podatke“ i otvori sačuvanu datoteku.
          </p>
        </div>
      </details>
    </BaseModal>
  )
}
