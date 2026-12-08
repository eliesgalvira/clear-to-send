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
            'Stations share one unscheduled channel. Whenever two transmissions overlap, both collide and must be sent again later.'
          }
        </MathText>
      </PageHead>

      <Section n="4.1" title="Throughput against load">
        <P>
          <MathText>
            {
              'Measure time in units of one packet transmission time $T$. Offered load $G$ counts all attempts per $T$, fresh packets and retries together, while throughput $S$ counts successful packets per $T$, the fraction of channel time carrying intact data. The horizontal axis in Fig. 4.1 is logarithmic, so each vertical grid line multiplies $G$ by 10.'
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
              'The lower panel explains why the three curves sit at different heights. For a blue packet sent at $t = 0$ in pure Aloha, any other attempt starting inside the red-hatched $2T$ stretch from $-T$ to $T$ overlaps and destroys it. Because attempts follow a Poisson process of rate $G$ per $T$, a packet survives with probability $e^{-2G}$.'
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
              "Slotted Aloha restricts starts to slot boundaries, so collisions happen only within the packet's own slot and the red-hatched window halves to $T$. "
            }
          </MathText>
          <strong className="font-medium">
            Halving the vulnerable period doubles peak throughput
          </strong>
          <MathText>
            {
              ', lifting the maximum from $1/(2e) = 0.184$ at $G = 0.5$ to $1/e = 0.368$ at $G = 1$.'
            }
          </MathText>
        </P>
        <P>
          <MathText>
            {
              'In carrier-sense multiple access, CSMA, a station listens before sending and transmits only when the channel is idle. Another station can collide with it only during the propagation delay $\\tau$ before the first signal arrives, shrinking the red-hatched window to $aT$ where $a = \\tau/T$. When $a$ is small, the solid blue CSMA curve climbs far above both Aloha curves, and dragging $a$ upward widens the window and pulls CSMA down toward them.'
            }
          </MathText>
        </P>
        <Eq n="4.2">
          {'S_{\\text{CSMA}} = \\frac{G\\,e^{-aG}}{G\\,(1+2a) + e^{-aG}}'}
        </Eq>
        <P>
          <MathText>
            {
              'Past each peak, sending more attempts yields fewer successes. Every collision adds retries that push $G$ even higher, so '
            }
          </MathText>
          <strong className="font-medium">
            a channel pushed past its peak slides into congestion on its own
          </strong>
          <MathText>{'.'}</MathText>
        </P>
      </div>

      <Section n="4.2" title="Senses and blocks per successful packet">
        <P>
          <MathText>
            {
              'In non-persistent CSMA, every attempt begins by sensing the channel, so $G$ counts channel senses. A station that hears a busy channel is blocked and waits a random time before sensing again, whereas one that hears an idle channel transmits and succeeds with probability $e^{-aG}$. '
            }
          </MathText>
          <strong className="font-medium">
            <MathText>
              {
                'Each successful packet therefore costs $G/S$ senses and $e^{aG}$ transmissions'
              }
            </MathText>
          </strong>
          <MathText>
            {', with the difference equal to the blocked senses.'}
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
              'When propagation delay is negligible, $a = 0$, every transmission succeeds with $e^{aG} = 1$, so senses per success simplify to $G + 1$ and blocks per success equal $G$, the shortcut behind Final 2024 Q16.'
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
