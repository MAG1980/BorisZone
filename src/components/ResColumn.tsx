import type { MouseEvent } from 'react'
import { useIsMobile } from '@/lib/useIsMobile'
import { cn } from '@/lib/utils'
import { Droppable } from './Droppable.tsx'
import { PsItem, psItemCompactClass } from './PsItem.tsx'
import type { Res } from '@/data/types/res'
import type { Ps } from '@/data/types/ps'

interface Props {
  res: Res
  psList: Ps[]
  answers: Ps[]
  activePsId: number | null
  onShowHint?: (ps: Ps, e: MouseEvent) => void
}

/** Колонка одного РЭС: заголовок и зона для перетаскивания подстанций. Ширину задаёт grid-контейнер в GameBoard: на мобильных (<768px) 3 колонки в ряд, на ≥768px — 2 колонки шириной до 460px, поэтому собственных ограничений по ширине у колонки нет. Высота — по строке сетки: от 768px колонка растягивается до высоты соседа по строке (выравнивание по умолчанию, align-items: stretch), поэтому в ряду нет «рваного» низа; белую зону дропа забирает остаток высоты (grow), и она держит минимум в один чип (md:min-h-[78px] — высота чипа PsItem 70px плюс отступ p-1 сверху и снизу), чтобы даже пустое РЭС можно было принять подстанцию. Пустая зона дропа показывает подсказку «Перетащите сюда нужные ПС»: цвет текста задан явно (text-slate-400), потому что grid-контейнер в GameBoard красит текст в белый и на белой зоне дропа он иначе не виден. Отступ колонки — p-2 (на десктопе — p-3), а колонка не выпускает содержимое за свои границы, поэтому все РЭС зоны видны одновременно. Минимальная высота колонки совпадает с высотой чипа PsItem: min-h-[48px] до 768px и min-h-[70px] на десктопе; название РЭС полностью помещается внутрь колонки. */
export const ResColumn = ({
  res,
  psList,
  answers,
  activePsId,
  onShowHint,
}: Props) => {
  const isMobile = useIsMobile()

  /**
   * Верные подстанции этого РЭС — как множество id: сравнение по id, а не
   * по ссылке на объект, поэтому проверка не ломается на дубликатах.
   */
  const answerIds = new Set(answers.map((ps) => ps.id))

  /** В колонке лежит весь набор ПС этого РЭС и ничего лишнего. */
  const matches =
    psList.length > 0 &&
    psList.length === answers.length &&
    psList.every((ps) => answerIds.has(ps.id))

  /** В колонке лежит ПС из чужого РЭС (до 768px это видно только по цвету колонки). */
  const hasForeign = psList.some((ps) => ps.resId !== res.id)

  return (
    <div
      className={cn(
        'flex flex-col min-h-[48px] md:min-h-[70px] overflow-hidden bg-blue-500 rounded-lg p-2 gap-2 md:p-3',
        matches && 'bg-teal-500',
        // На мобильных (<768px) чипы внутри колонки скрыты вместе с зоной дропа,
        // поэтому о неправильно расставленных ПС сообщает цвет самой колонки.
        isMobile && hasForeign && 'bg-red-500'
      )}
    >
      <div className="flex min-h-0 justify-center items-center overflow-hidden px-1 py-1 text-[10px] leading-tight break-words text-center md:px-2 md:py-3 md:text-base">
        {res.name}
      </div>
      {/* На мобильных (< 768px) зона дропа с чипами не отображается.
          min-h — высота одного чипа: колонка больше не растягивается
          по самой высокой в строке, и без этого минимума у пустого РЭС
          не осталось бы заметной зоны для перетаскивания. */}
      {!isMobile && (
        <Droppable
          id={String(res.id)}
          className="grow p-1 rounded-lg bg-white md:min-h-[78px]"
        >
          <div className="flex h-full flex-wrap content-center justify-center gap-1 rounded-lg">
            {/* Пустое РЭС: подсказка занимает всю ширину зоны дропа и центрируется.
                text-slate-400 задан явно — иначе белый текст контейнера GameBoard
                не читался бы на белом фоне зоны. */}
            {psList.length === 0 ? (
              <p className="w-full px-1 py-2 text-center text-xs text-slate-400 md:text-sm">
                Перетащите сюда нужные ПС
              </p>
            ) : (
              psList.map((ps) => (
                <PsItem
                  key={ps.id}
                  ps={ps}
                  variant={ps.resId === res.id ? 'success' : 'danger'}
                  active={ps.id === activePsId}
                  onShowHint={onShowHint}
                  className={psItemCompactClass}
                />
              ))
            )}
          </div>
        </Droppable>
      )}
    </div>
  )
}
