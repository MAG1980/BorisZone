import { useEffect, useState } from 'react'
import App from './App.tsx'
import { VlPage } from './components/VlPage.tsx'
import { cn } from '@/lib/utils'

/** Маршруты приложения: игра и страница визуализации ВЛ. */
type AppRoute = 'game' | 'vl'

/** Текущий маршрут по hash: #/vl — страница ВЛ, всё остальное — игра. */
const readRoute = (): AppRoute => {
  if (typeof window === 'undefined') return 'game'
  return window.location.hash.startsWith('#/vl') ? 'vl' : 'game'
}

const links: { route: AppRoute; hash: string; label: string }[] = [
  { route: 'game', hash: '#/', label: 'Игра' },
  { route: 'vl', hash: '#/vl', label: 'Линии электропередач' },
]

/** Каркас приложения: верхняя навигация и активная страница. */
export const AppShell = () => {
  const [route, setRoute] = useState<AppRoute>(readRoute)

  useEffect(() => {
    const handleHashChange = () => setRoute(readRoute())
    window.addEventListener('hashchange', handleHashChange)
    return () => window.removeEventListener('hashchange', handleHashChange)
  }, [])

  return (
    <div className="flex h-full min-h-0 flex-col bg-slate-900">
      <nav
        aria-label="Основная навигация"
        className="flex shrink-0 items-center gap-1.5 border-b border-white/10 bg-slate-900/95 px-3 py-2 shadow sm:px-4"
      >
        <span className="mr-1 hidden text-sm font-bold tracking-wide text-slate-400 sm:inline">
          ПС БЗ
        </span>
        {links.map((link) => {
          const active = route === link.route
          return (
            <a
              key={link.route}
              href={link.hash}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'rounded-lg px-3 py-1.5 text-sm font-semibold transition sm:text-base',
                active
                  ? 'bg-blue-600 text-white shadow'
                  : 'text-slate-300 hover:bg-slate-700 hover:text-white'
              )}
            >
              {link.label}
            </a>
          )
        })}
      </nav>
      <div className="min-h-0 flex-1 overflow-hidden">
        {route === 'vl' ? <VlPage /> : <App />}
      </div>
    </div>
  )
}
