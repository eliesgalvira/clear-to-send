import { useState } from 'react'
import { Column, P, PageHead, Section } from '@/components/layout/Page.tsx'
import { Eq, MathText } from '@/components/math/Tex.tsx'
import { AccessFigure, type AccessState } from '@/figures/AccessFigure.tsx'
import { ExamList } from '@/components/layout/ExamList.tsx'
import {
  alohaServiceTime,
  npCsmaBlocksPerSuccess,
  npCsmaSensesPerSuccess,
  pureAlohaSuccess,
  slottedAlohaSuccess,
} from '@/domain/access.ts'
import { fmt, ms } from '@/lib/format.ts'

const FIGURE_ID = 'fig-4-1'

// Final 2024 Q18: 25 attempts/s, 128 octets at 256 kbps, 60 km at 300 000 km/s.
const q18T = (128 * 8) / 256e3
const q18 = { G: 25 * q18T, a: 60 / 300_000 / q18T }
// Final 2024 Q20: 3.8 attempts/s, packets of 197 ms.
const q20 = { G: 3.8 * 0.197, a: 0.05 }
// Final 2024 Q16: 1.7 senses per success with a = 0 means G = 0.7.
const q16 = { G: 0.7, a: 0 }
// Final 2024 Q17: pure Aloha, 125 octets at 200 kbps, 40 attempts/s.
const q17T = (125 * 8) / 200e3
const q17G = 40 * q17T
const q17S = alohaServiceTime({
  T: q17T,
  success: pureAlohaSuccess(q17G),
  ack: 0,
  timeout: 3,
  backoffMax: 12,
})

export function AccessPage() {
  const [state, setState] = useState<AccessState>({ G: 0.5, a: 0.01 })
  const load = (s: AccessState) => {
    setState(s)
    document
      .getElementById(FIGURE_ID)
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <Column>
      <PageHead tema="04" title="Sharing one channel at random">
        <MathText>
          {
            'Many stations share one channel and nobody hands out turns. A station sends when it has a packet, and if two transmissions overlap both are lost and sent again later.'
          }
        </MathText>
      </PageHead>

      <Section n="4.1" title="Throughput against load">
        <P>
          <MathText>
            {
              'Measure time in packet transmission times $T$. The load $G$ counts every attempt per $T$, new packets and retries together. The throughput $S$ counts the packets that get through per $T$, which is also the fraction of time the channel carries a packet that arrives intact. The horizontal axis of the figure is logarithmic, so each grid line to the right multiplies the load by 10.'
            }
          </MathText>
        </P>
      </Section>

      <div id={FIGURE_ID} className="scroll-mt-4">
        <AccessFigure state={state} onState={setState} />
      </div>

      <div className="space-y-5">
        <P>
          <MathText>
            {
              'The lower panel shows why the curves separate. In pure Aloha a packet sent at $t = 0$ is destroyed by any other that starts between $-T$ and $T$, a window of $2T$. Attempts form a Poisson stream with $G$ per $T$, so the chance that none starts in that window is $e^{-2G}$.'
            }
          </MathText>
        </P>
        <Eq n="4.1">
          {
            'S_{\\text{pure}} = G\\,e^{-2G}, \\qquad S_{\\text{slot}} = G\\,e^{-G}'
          }
        </Eq>
        <P>
          <MathText>
            {
              'Slotted Aloha only lets a station start at slot boundaries, so a packet collides only with packets in its own slot and the window shrinks to $T$. That doubles the peak, from $1/2e = 0.184$ at $G = 0.5$ to $1/e = 0.368$ at $G = 1$.'
            }
          </MathText>
        </P>
        <P>
          <MathText>
            {
              'In CSMA a station listens first and sends only if the channel is free. A collision then needs a second station to start before the first signal reaches it, which takes the propagation delay $\\tau$. The window is $aT$ with $a = \\tau/T$, and for small $a$ the curve rises far above both Alohas. Drag $a$ up and the window grows while the curve falls toward them.'
            }
          </MathText>
        </P>
        <Eq n="4.2">
          {'S_{\\text{CSMA}} = \\frac{G\\,e^{-aG}}{G\\,(1+2a) + e^{-aG}}'}
        </Eq>
        <P>
          <MathText>
            {
              'To the right of each peak more attempts give fewer successes. Every failed packet comes back as a retry, which raises $G$ further, so a channel that drifts past its peak keeps sliding down.'
            }
          </MathText>
        </P>
      </div>

      <Section n="4.2" title="Senses and blocks per successful packet">
        <P>
          <MathText>
            {
              'In non-persistent CSMA every attempt starts by sensing the channel, so $G$ counts senses. A station that finds the channel busy is blocked and tries again after a random time. One that finds it free transmits, and the transmission survives with probability $e^{-aG}$. Per successful packet that makes $G/S$ senses and $e^{aG}$ transmissions, and the difference is the number of blocks.'
            }
          </MathText>
        </P>
        <Eq n="4.3">
          {
            '\\frac{G}{S} = G\\,(1+2a)\\,e^{aG} + 1, \\qquad \\text{blocks} = \\frac{G}{S} - e^{aG}'
          }
        </Eq>
        <P>
          <MathText>
            {
              'With $a = 0$ no transmission is ever lost, so the senses per success are $G + 1$ and the blocks are exactly $G$. Final 2024 Q16 rests on that.'
            }
          </MathText>
        </P>
      </Section>

      <Section n="4.3" title="Exam questions on this figure">
        <ExamList
          items={[
            {
              id: 'q16',
              source: 'Final 2024 Q16',
              question:
                'Non-persistent CSMA with negligible propagation delay, 1.7 senses per correctly sent packet. How many blocks per correct packet?',
              answer: `$G/S = G + 1 = 1.7$ gives $G = 0.7$, and the blocks are $${fmt(npCsmaBlocksPerSuccess(q16.G, q16.a), 2)}$, option (d).`,
              action: { label: 'Load in Fig. 4.1', onClick: () => load(q16) },
            },
            {
              id: 'q18',
              source: 'Final 2024 Q18, Final 2021 Q18',
              question:
                'Unslotted non-persistent CSMA, 25 attempts/s, 128 octets at 256 kbps, 60 km at 300 000 km/s. Senses per correct packet?',
              answer: `$T = ${ms(q18T, 0)}$ ms, so $G = ${fmt(q18.G, 2)}$ and $a = ${fmt(q18.a, 3)}$. Then $G/S = ${fmt(npCsmaSensesPerSuccess(q18.G, q18.a), 3)}$, option (a), 1.11.`,
              action: { label: 'Load in Fig. 4.1', onClick: () => load(q18) },
            },
            {
              id: 'q20',
              source: 'Final 2024 Q20, Final 2021 Q7',
              question:
                'Slotted Aloha, 3.8 attempts/s including retries, packets of 197 ms. Mean collisions per second?',
              answer: `$G = 3.8 \\times 0.197 = ${fmt(q20.G, 3)}$. A fraction $e^{-G} = ${fmt(slottedAlohaSuccess(q20.G), 3)}$ of the attempts succeed, so $3.8\\,(1 - e^{-G}) = ${fmt(3.8 * (1 - slottedAlohaSuccess(q20.G)), 2)}$ packets collide per second, option (b), 2.`,
              action: { label: 'Load in Fig. 4.1', onClick: () => load(q20) },
            },
            {
              id: 'q17',
              source: 'Final 2024 Q17',
              question:
                'Pure Aloha, 125 octets at 200 kbps, 40 attempts/s, timeout 3T, back-off uniform between 0 and 12T, ACK time negligible. Mean service time?',
              answer: `$T = ${ms(q17T, 0)}$ ms and $G = ${fmt(q17G, 1)}$, so a transmission succeeds with probability $e^{-2G} = ${fmt(pureAlohaSuccess(q17G), 4)}$. Each failure costs $T + 3T + 6T = 10T$, and there are $e^{2G} - 1$ failures per success, which gives ${ms(q17S, 1)} ms, option (d).`,
              action: {
                label: 'Load in Fig. 4.1',
                onClick: () => load({ G: q17G, a: state.a }),
              },
            },
          ]}
        />
      </Section>
    </Column>
  )
}
