import { NavLink, Link } from 'react-router-dom'
import { Wordmark } from '@/components/brand/Logo.tsx'
import { siteRoutes } from '@/lib/routes.ts'

export function SiteHeader() {
  const live = siteRoutes.filter((r) => r.status === 'available')
  return (
    <header className="border-b border-rule">
      <div className="mx-auto flex max-w-[1120px] flex-wrap items-center justify-between gap-x-8 gap-y-2 px-4 py-3 sm:px-8">
        <Link to="/" aria-label="Clear to Send, home" className="block py-1">
          <Wordmark compact className="h-[22px] w-auto" />
        </Link>
        <nav aria-label="Units" className="-mx-1 flex gap-x-5 overflow-x-auto">
          {live.map((r) => (
            <NavLink
              key={r.path}
              to={r.path}
              className={({ isActive }) =>
                `flex items-baseline gap-1.5 px-1 py-1 text-[15px] no-underline ${
                  isActive ? 'text-ink' : 'text-slate hover:text-ink'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span className="num text-[12px] text-cyanotype">
                    {r.tema}
                  </span>
                  <span
                    className={
                      isActive ? 'border-b border-cyanotype' : undefined
                    }
                  >
                    {r.label}
                  </span>
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  )
}
