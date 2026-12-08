import { useState } from 'react'
import { Column, P, PageHead, Section } from '@/components/layout/Page.tsx'
import { Eq, MathText } from '@/components/math/Tex.tsx'
import { ChainFigure, type Projection } from '@/figures/ChainFigure.tsx'
import { ErlangFigure } from '@/figures/ErlangFigure.tsx'
import {
  type Preset,
  type QueueState,
  presets,
  specOf,
} from '@/figures/queue-systems.ts'
import { ExamList } from '@/components/layout/ExamList.tsx'
import { erlangB, solveQueue } from '@/domain/queues.ts'
import { fmt, ms, prob } from '@/lib/format.ts'

const FIGURE_ID = 'fig-2-1'

export function QueuesPage() {
  const [state, setState] = useState<QueueState>({
    system: 'mmm',
    A: 2.4,
    m: 3,
    q: 2,
    Ts: 0.01,
  })
  const [projection, setProjection] = useState<Projection>('N')

  const load = (p: Preset) => {
    setState(p.state)
    if (p.id === 'final-2024-q1') setProjection('N')
    document
      .getElementById(FIGURE_ID)
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <Column>
      <PageHead tema="02" title="One birth-death chain, five queueing systems">
        <MathText>
          {
            'Five Markovian queues in Tema 2 share one state chain. Choosing the number of parallel servers $m$ and waiting places $q$ switches between M/M/1, M/M/m, M/M/1/K, M/M/m/m, and M/M/m/K.'
          }
        </MathText>
      </PageHead>

      <Section n="2.1" title="The balance cut">
        <P>
          <MathText>
            {
              'Each circle in Fig. 2.1 is a state $n$ counting the packets in the system. Blue arcs above carry arrivals forward at rate $\\lambda$, and black arcs below carry departures back. Because at most $m$ packets are served at once, the departure rate climbs as $\\mu, 2\\mu, \\dots$ and caps at $m\\mu$ once all $m$ servers are busy.'
            }
          </MathText>
        </P>
      </Section>

      <div id={FIGURE_ID} className="scroll-mt-4">
        <ChainFigure
          state={state}
          onState={setState}
          projection={projection}
          onProjection={setProjection}
        />
      </div>

      <div className="space-y-5">
        <P>
          <MathText>
            {
              'Drag the red dashed cut across the chain between states $k-1$ and $k$. Only two arcs cross that boundary, arrivals leaving $k-1$ at rate $\\lambda$ and departures leaving $k$ at rate $\\min(k,m)\\mu$. '
            }
          </MathText>
          <strong className="font-medium">
            In steady state, the rightward flow and leftward flow across any cut
            must match
          </strong>
          <MathText>
            {
              ', so the two rates printed in red above the line stay equal wherever you place it.'
            }
          </MathText>
        </P>
        <Eq n="2.1">{'\\lambda\\, p_{k-1} = \\min(k, m)\\,\\mu\\; p_k'}</Eq>
        <P>
          <MathText>
            {
              'Stepping that cut upward from state 0 writes every state probability $p_n$ as a multiple of $p_0$, and requiring all probabilities to sum to 1 fixes $p_0$. Writing the offered traffic in erlangs as $A = \\lambda/\\mu$ gives the product form for the whole family.'
            }
          </MathText>
        </P>
        <Eq n="2.2">
          {
            'p_n = p_0\\,\\frac{A^n}{n!}\\ \\ (n \\le m), \\qquad p_n = p_0\\,\\frac{A^n}{m!\\,m^{\\,n-m}}\\ \\ (n \\ge m)'
          }
        </Eq>
      </div>

      <Section n="2.2" title="Lost packets and the carried rate">
        <P>
          <MathText>
            {
              'Switch Fig. 2.1 to M/M/1/K. The chain stops at capacity $K = m + q$, drawn as the red circle and red bar, and any packet arriving when the system is full is dropped. Because Poisson arrivals sample the system at random instants, a property known as PASTA, '
            }
          </MathText>
          <strong className="font-medium">
            <MathText>
              {
                'the blocking probability $P_B$ equals the steady-state probability $p_K$ of that red state'
              }
            </MathText>
          </strong>
          <MathText>{'.'}</MathText>
        </P>
        <Eq n="2.3">
          {
            'P_B = p_K, \\qquad \\lambda_c = \\lambda\\,(1 - P_B), \\qquad T = \\frac{N}{\\lambda_c}'
          }
        </Eq>
        <P>
          <MathText>
            {
              "Little's law relates the mean occupancy $N$ to the packets that actually enter the system, which arrive at the carried rate $\\lambda_c = \\lambda(1 - P_B)$. Plugging the offered rate $\\lambda$ into $T = N/\\lambda_c$ instead underestimates the time in system by the factor $1 - P_B$."
            }
          </MathText>
        </P>
        <P>
          <MathText>
            {
              'Set $A = 1$ in M/M/1/K so that $\\lambda = \\mu$. Every upper and lower arc now carries the same rate, which forces $p_{k-1} = p_k$ across every cut and flattens all bars to $1/(K+1)$. The geometric formula $p_k = (1-\\rho)\\rho^k / (1-\\rho^{K+1})$ evaluates to $0/0$ at $\\rho = 1$, a special case tested in both the 2021 and 2024 finals.'
            }
          </MathText>
        </P>
      </Section>

      <Section n="2.3" title="Waiting against waiting in the queue">
        <P>
          <MathText>
            {
              'Switch Fig. 2.1 to M/M/m. An arriving packet waits whenever all $m$ servers are busy, which covers every hatched bar from state $m$ upward, and their combined height is the Erlang C waiting probability $P_w = P(N \\ge m)$.'
            }
          </MathText>
        </P>
        <P>
          <MathText>
            {
              'Select $N_q$ under the chain. States $0$ through $m$ all have zero packets waiting in the buffer, so their bars collapse into $n_q = 0$, leaving dashed outlines behind. '
            }
          </MathText>
          <strong className="font-medium">
            <MathText>
              {
                'State $m$ has an empty queue yet still forces the next arrival to wait'
              }
            </MathText>
          </strong>
          <MathText>
            {
              ', so finding someone already queued is strictly less likely than waiting.'
            }
          </MathText>
        </P>
        <Eq n="2.4">{'P(N_q \\ge 1) = P(N \\ge m+1) = \\rho\\, P_w'}</Eq>
        <P>
          <MathText>
            {
              'In M/M/m/K, arrivals at the red state $n = K$ are dropped rather than queued, so the waiting probability over all arrivals is the hatched area $p_m + \\dots + p_{K-1}$ alone. Conditioning on accepted packets divides that hatched sum by $1 - P_B$, and the 2021 practical control asks for both numbers.'
            }
          </MathText>
        </P>
      </Section>

      <Section n="2.4" title="The wait has a spike at zero">
        <P>
          <MathText>
            {
              'Select $T_w$ under the chain. Any accepted packet that finds a free server waits exactly 0 ms, piling a probability mass of $1 - P_w$ onto the black arrow at $t = 0$. Only the remaining fraction $P_w$ spreads across the blue curve for $t > 0$, where M/M/1 and M/M/m follow an exponential tail of rate $m\\mu - \\lambda$.'
            }
          </MathText>
        </P>
        <Eq n="2.5">
          {
            'f_{T_w}(t) = (1-P_w)\\,\\delta(t) + P_w\\,(m\\mu-\\lambda)\\,e^{-(m\\mu-\\lambda)t}, \\qquad t \\ge 0'
          }
        </Eq>
        <P>
          <strong className="font-medium">
            <MathText>
              {
                'Because of that point mass at zero, $T_w$ is a mixed distribution'
              }
            </MathText>
          </strong>
          <MathText>
            {
              ', which explains the tall bar at the origin in the Lab 2 histogram. Adding service time removes the spike in M/M/1, leaving total time in system $T = T_w + T_s$ purely exponential with rate $\\mu - \\lambda$.'
            }
          </MathText>
        </P>
      </Section>

      <Section n="2.5" title="Erlang B against Erlang C">
        <P>
          <MathText>
            {
              'Compare $m$ servers at the same offered traffic $A$ with and without a waiting room. In the M/M/m/m loss system, Erlang B, packets that find all servers busy leave and add zero work. In the M/M/m waiting system, Erlang C, those packets stay and claim service later, keeping the servers full longer and raising the chance that the next arrival finds them full too.'
            }
          </MathText>
        </P>
      </Section>

      <ErlangFigure />

      <div className="space-y-5">
        <P>
          <strong className="font-medium">
            <MathText>
              {
                'The solid blue Erlang C curve stays above the dashed red Erlang B curve for every $A < m$'
              }
            </MathText>
          </strong>
          <MathText>
            {
              ', and the black gap between them widens as $A$ nears $m$, where the waiting system saturates while the loss system drops more traffic. One closed relation links both values, so an Erlang B figure gives Erlang C directly.'
            }
          </MathText>
        </P>
        <Eq n="2.6">{'P_D = \\frac{m\\,P_B}{m - A\\,(1 - P_B)}'}</Eq>
      </div>

      <Section n="2.6" title="Exam questions on this chain">
        <ExamList
          items={presets.map((p) => ({
            id: p.id,
            source: p.source,
            question: p.question,
            answer: answerFor(p),
            action: { label: 'Load in Fig. 2.1', onClick: () => load(p) },
          }))}
        />
      </Section>
    </Column>
  )
}

function answerFor(p: Preset): string {
  const r = solveQueue(specOf(p.state))
  switch (p.id) {
    case 'final-2024-q1':
      return `Every $p_k = 1/(K+1) = ${fmt(1 / (r.K + 1), 4)}$, so (d) is the true statement. $N = ${fmt(r.N, 2)}$ and $N_s = ${fmt(r.Ns, 3)}$.`
    case 'control-2021':
      return `$P_B = p_5 = ${prob(r.PB)}$. Waiting over all arrivals $p_3 + p_4 = ${prob(r.Pwait)}$, over accepted packets ${prob(r.PwaitAccepted)}. Interarrival time ${ms(1 / r.lambda, 1)} ms for $T_s = 10$ ms.`
    case 'labs-3-4':
      return `Erlang C $P_w = ${prob(r.PallBusy)}$ and $P(N_q \\ge 1) = ${prob(r.PqPositive)}$. With no queue, Erlang B $P_B = ${prob(erlangB(p.state.m, p.state.A))}$.`
    case 'lab-2':
      return `$p_0 = ${fmt(r.p[0] ?? 0, 2)}$, $N = ${fmt(r.N, 2)}$, $T = ${ms(r.T, 0)}$ ms, $T_w = ${ms(r.Tw, 0)}$ ms.`
    default:
      return ''
  }
}
