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
          An interactive book for Anàlisi i Avaluació de Xarxes at the UPC. It
          covers queues and loss systems, how a network splits a flow over two
          links, and how stations share one channel.
        </p>
      </header>

      <div className="mt-12 space-y-5">
        <P>
          <MathText>
            {
              'A server sends packets that take $T_s = 100$ ms each, and they arrive at $\\lambda = 8$ paq/s. The server is busy $\\rho = \\lambda T_s = 0.8$ of the time either way. The figure below lets you change how the arrivals are spaced.'
            }
          </MathText>
        </P>
      </div>

      <BurstFigure />

      <div className="space-y-5">
        <P>
          <MathText>
            {
              'With clockwork arrivals the packets come 125 ms apart and each leaves after 100 ms, so every packet finds the server empty. The trace is a row of identical pulses with the same 25 ms gap between them, and nobody waits.'
            }
          </MathText>
        </P>
        <P>
          <MathText>
            {
              'Under Poisson the gaps between arrivals are random with the same 125 ms mean, and service times vary around 100 ms. Some packets land close together, the server can only send one of them, and the others stack up in the hatched area. Later there are long gaps where the server sits idle, but that idle time cannot be spent on packets that already waited. That is how a queue builds while the server still has 20% spare capacity.'
            }
          </MathText>
        </P>
        <P>
          <MathText>
            {
              'For M/M/1 the mean wait has a closed form. The simulated wait in the table, averaged over 200 000 packets, comes out close to it.'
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
              'The factor $1/(1-\\rho)$ is the reason loads near 1 are dangerous. Move $\\lambda$ to 9 paq/s and the wait reaches 900 ms; at 9.5 paq/s it is 1.9 s. The clockwork server still waits 0 ms at both.'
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
