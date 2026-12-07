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
            'M/M/1, M/M/m, M/M/1/K, M/M/m/m and M/M/m/K are the same chain of states with different limits. Two numbers decide which one you have, the number of servers $m$ working in parallel and the number of places $q$ in the queue.'
          }
        </MathText>
      </PageHead>

      <Section n="2.1" title="The balance cut">
        <P>
          <MathText>
            {
              'Each circle in the figure is a state $n$, the number of packets in the system. The arcs above are arrivals, at rate $\\lambda$ from every state. The arcs below are departures. With $n$ packets inside, $\\min(n, m)$ of them are being served, so the departure rate out of state $n$ grows as $\\mu, 2\\mu, \\dots$ until it stops at $m\\mu$ once every server is busy.'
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
              'Drag the red dashed line. It cuts the chain between states $k-1$ and $k$, and the only ways across it are the arc above, leaving $k-1$ at rate $\\lambda$, and the arc below, leaving $k$ at rate $\\min(k,m)\\mu$. In equilibrium the system crosses the line as often in one direction as in the other, so the two flows printed over the line are equal wherever you put it.'
            }
          </MathText>
        </P>
        <Eq n="2.1">{'\\lambda\\, p_{k-1} = \\min(k, m)\\,\\mu\\; p_k'}</Eq>
        <P>
          <MathText>
            {
              'Starting at $p_0$ and moving the cut one state at a time gives each $p_n$ as a product of ratios, and the probabilities summing to 1 fixes $p_0$. With $A = \\lambda/\\mu$:'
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
              'Choose M/M/1/K. The chain now ends at $K = m + q$, the red state, and a packet that arrives while the system is in it is lost. Poisson arrivals see the states with their time-average probabilities (PASTA), so the fraction of packets lost is the probability of the red state.'
            }
          </MathText>
        </P>
        <Eq n="2.3">
          {
            'P_B = p_K, \\qquad \\lambda_c = \\lambda\\,(1 - P_B), \\qquad T = \\frac{N}{\\lambda_c}'
          }
        </Eq>
        <P>
          <MathText>
            {
              "Only $\\lambda_c$ packets per second get in, and Little's law counts the packets that are in the system, so it has to divide by $\\lambda_c$. Dividing by $\\lambda$ gives a time that is too short by the factor $1 - P_B$."
            }
          </MathText>
        </P>
        <P>
          <MathText>
            {
              'Set $A = 1$ in M/M/1/K. Every arc above has rate $\\lambda$ and every arc below has rate $\\mu = \\lambda$, so each cut forces $p_{k-1} = p_k$ and all bars come out at $1/(K+1)$. The usual closed form $p_k = (1-\\rho)\\rho^k / (1-\\rho^{K+1})$ is $0/0$ there, and both the 2021 and the 2024 finals ask about this case.'
            }
          </MathText>
        </P>
      </Section>

      <Section n="2.3" title="Waiting against waiting in the queue">
        <P>
          <MathText>
            {
              'Choose M/M/m. An arrival waits when it finds every server busy, which is any state $n \\ge m$, the hatched bars. Their total is Erlang C, $P_w = P(N \\ge m)$.'
            }
          </MathText>
        </P>
        <P>
          <MathText>
            {
              'Now show $N_q$. States 0 to $m$ all have an empty queue, so their bars merge into the single bar $n_q = 0$ (the dashed outlines are where they came from). State $m$ is in that bar even though an arrival there waits, which is why $P(N_q \\ge 1)$ is smaller than $P_w$:'
            }
          </MathText>
        </P>
        <Eq n="2.4">{'P(N_q \\ge 1) = P(N \\ge m+1) = \\rho\\, P_w'}</Eq>
        <P>
          <MathText>
            {
              'In M/M/m/K the packets that arrive at $n = K$ are lost and never wait, so the waiting probability over all arrivals is the hatched mass alone. Over the packets that get in, it is divided by $1 - P_B$. The 2021 practical control asks for both.'
            }
          </MathText>
        </P>
      </Section>

      <Section n="2.4" title="The wait has a spike at zero">
        <P>
          <MathText>
            {
              'Show $T_w$. A packet that finds a free server waits exactly 0, so a fraction $1 - P_w$ of all packets sits at the single point $t = 0$, drawn as the arrow. Only the remaining $P_w$ spread over $t > 0$, and in M/M/1 and M/M/m that spread is exponential with rate $m\\mu - \\lambda$.'
            }
          </MathText>
        </P>
        <Eq n="2.5">
          {
            'f_{T_w}(t) = (1-P_w)\\,\\delta(t) + P_w\\,(m\\mu-\\lambda)\\,e^{-(m\\mu-\\lambda)t}, \\qquad t \\ge 0'
          }
        </Eq>
        <P>
          <MathText>
            {
              'This is why the histogram of $T_w$ in Lab 2 has one very tall bar at the origin, and why $T_w$ alone is not exponential. The time in system $T = T_w + T_s$ is exponential in M/M/1, with rate $\\mu - \\lambda$.'
            }
          </MathText>
        </P>
      </Section>

      <Section n="2.5" title="Erlang B against Erlang C">
        <P>
          <MathText>
            {
              'Take $m$ servers and offered traffic $A$. In M/M/m/m a packet that finds them all busy leaves and adds no work. In M/M/m it stays and is served later, which keeps the servers busy for longer, so later packets are more likely to find them all busy too.'
            }
          </MathText>
        </P>
      </Section>

      <ErlangFigure />

      <div className="space-y-5">
        <P>
          <MathText>
            {
              'The blue curve is above the red one for every $A < m$, and the gap is widest near $A = m$, where M/M/m stops being stable while M/M/m/m just loses more. The two are tied by one formula, so a table of Erlang B is enough to get Erlang C:'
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
