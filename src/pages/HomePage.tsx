import { Link } from 'react-router-dom'
import { Wordmark } from '@/components/brand/Logo.tsx'
import { Column, P } from '@/components/layout/Page.tsx'
import { Eq, MathText } from '@/components/math/Tex.tsx'
import { BurstFigure } from '@/figures/BurstFigure.tsx'
import { siteRoutes } from '@/lib/routes.ts'

export function HomePage() {
  return (
    <Column>
      <header className="pt-14 sm:pt-20">
        <h1 className="sr-only">Clear to Send</h1>
        <Wordmark className="h-auto w-full" />
        <p className="mt-6 font-display text-[22px] font-medium text-cyanotype sm:text-[26px]">
          Hold the burst. Share the channel.
        </p>
        <p className="mt-5 text-[19px] leading-relaxed">
          Interactive companion for Anàlisi i Avaluació de Xarxes at the UPC.
        </p>
      </header>

      <div className="mt-12 space-y-5">
        <P>
          <MathText>
            {
              'Why does a queue form when a server still has 20% spare capacity? In Fig. 0.1, one server takes an average of $T_s = 100$ ms per packet while packets arrive at $\\lambda = 8$ paq/s, keeping the server busy $\\rho = \\lambda T_s = 0.8$ of the time. Switch between Clockwork and Poisson to see what changes when the same load arrives in random bursts.'
            }
          </MathText>
        </P>
      </div>

      <BurstFigure />

      <div className="space-y-5">
        <P>
          <MathText>
            {
              'Under Clockwork, D/D/1, the blue ticks on the arrivals rail fall every 125 ms and each packet finishes in 100 ms. Every packet finds the server empty after a 25 ms idle gap, so the trace stays a row of solid blue blocks at height 1 with no hatched waiting area.'
            }
          </MathText>
        </P>
        <P>
          <MathText>
            {
              'Under Poisson, M/M/1, the mean gap between arrivals is still 125 ms and the mean service time is still 100 ms, yet both now vary at random. Whenever several blue ticks bunch up on the arrivals rail, the server handles one packet in the solid blue strip and the rest stack up in the hatched waiting area. Longer idle gaps arrive later, but '
            }
          </MathText>
          <strong className="font-medium">
            idle time that comes after a burst cannot be saved to absorb it
          </strong>
          <MathText>
            {', so a queue builds while the server stays free 20% of the time.'}
          </MathText>
        </P>
        <P>
          <MathText>
            {
              'For M/M/1 at $\\rho = 0.8$ and $T_s = 100$ ms, that randomness adds 400 ms of mean wait, matching the simulated average $\\bar T_w$ over 200 000 packets in the table below the trace.'
            }
          </MathText>
        </P>
        <Eq n="0.1">
          {
            'T_w = \\frac{\\rho}{1-\\rho}\\,T_s = \\frac{0.8}{0.2}\\cdot 100\\ \\text{ms} = 400\\ \\text{ms}'
          }
        </Eq>
        <P>
          <MathText>
            {
              'Because the denominator $1-\\rho$ shrinks toward zero as load nears 1, '
            }
          </MathText>
          <strong className="font-medium">
            small increases in traffic near capacity multiply the wait
          </strong>
          <MathText>
            {
              '. Drag $\\lambda$ to 9 paq/s and $T_w$ climbs to 900 ms, and at 9.5 paq/s it reaches 1900 ms, while the clockwork server stays at 0 ms.'
            }
          </MathText>
        </P>
      </div>

      <nav aria-label="Units" className="mt-20">
        <h2 className="text-[13px] font-normal">
          <span className="num tracking-wide text-slate uppercase">Units</span>
        </h2>
        <ol className="mt-3 border-t border-rule">
          {siteRoutes.map((r) => (
            <li key={r.path} className="border-b border-rule">
              <UnitRow route={r} />
            </li>
          ))}
        </ol>
      </nav>
    </Column>
  )
}

function UnitRow({ route }: { route: (typeof siteRoutes)[number] }) {
  const body = (
    <div className="grid grid-cols-[3rem_1fr] gap-x-4 py-5">
      <span className="num pt-1 text-[14px] text-cyanotype">{route.tema}</span>
      <div>
        <div className="flex flex-wrap items-baseline gap-x-3">
          <span className="font-display text-[21px] font-medium text-ink">
            {route.title}
          </span>
          {route.status === 'soon' && (
            <span className="num text-[12px] text-slate">in preparation</span>
          )}
        </div>
        <p className="mt-1 text-[15px] leading-snug text-slate">
          {route.topics}
        </p>
      </div>
    </div>
  )
  return route.status === 'available' ? (
    <Link
      to={route.path}
      className="block no-underline transition-colors hover:bg-ice"
    >
      {body}
    </Link>
  ) : (
    body
  )
}
