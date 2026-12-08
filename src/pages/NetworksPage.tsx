import { useState } from 'react'
import { Column, P, PageHead, Section } from '@/components/layout/Page.tsx'
import { Eq, MathText } from '@/components/math/Tex.tsx'
import {
  BifurcationFigure,
  ExamBifurcationFigure,
} from '@/figures/BifurcationFigure.tsx'
import {
  type Highlight,
  type NetState,
  exam2024,
  solveNet,
} from '@/figures/net-state.ts'
import { thresholdFlow } from '@/domain/bifurcation.ts'
import { Statement, Stepper } from '@/components/layout/Stepper.tsx'
import { fmt, kbps } from '@/lib/format.ts'

export function NetworksPage() {
  const [state, setState] = useState<NetState>(exam2024)
  const [step, setStep] = useState(0)

  const exam = solveNet(exam2024)
  const [r1, r2] = exam.residual
  const fu = exam.threshold
  const f = exam2024.lambdaAB * exam2024.L
  const spare = r1 + r2 - f
  const steps: {
    title: string
    body: string
    state: NetState
    highlight: Highlight
  }[] = [
    {
      title: 'Free capacity on each link',
      body: `The C→D flow is $500 \\times 800 = 400$ kbps, so link 1 carries $320$ kbps of it and link 2 carries $80$ kbps. What A can use is $C_1' = 1000 - 320 = ${kbps(r1, 0)}$ kbps and $C_2' = 500 - 80 = ${kbps(r2, 0)}$ kbps, the red brackets.`,
      state: { ...exam2024, lambdaAB: 0 },
      highlight: 'residual',
    },
    {
      title: 'Threshold flow (Q6)',
      body: `Link 2 joins when the level reaches the start of its curve, $L/C_2'$. With the free capacities, $f_u = C_1' - \\sqrt{C_1' C_2'} = ${kbps(r1, 0)} - \\sqrt{${kbps(r1, 0)} \\times ${kbps(r2, 0)}} = ${kbps(fu, 2)}$ kbps, option (b), 146 Kbps. With the raw capacities the same formula gives ${kbps(thresholdFlow([exam2024.C1, exam2024.C2]), 1)} kbps, which is not among the options.`,
      state: { ...exam2024, lambdaAB: fu / exam2024.L },
      highlight: 'threshold',
    },
    {
      title: 'Both links are in use',
      body: `At $\\lambda_{AB} = 700$ paq/s the flow is $f = 700 \\times 800 = ${kbps(f, 0)}$ kbps, above $f_u$, so the level is above the start of both curves. Together the links have $${kbps(r1, 0)} + ${kbps(r2, 0)} - ${kbps(f, 0)} = ${kbps(spare, 0)}$ kbps left over.`,
      state: exam2024,
      highlight: 'split',
    },
    {
      title: 'Rate over link 2 (Q7)',
      body: `The spare capacity splits in proportion to $\\sqrt{C_i'}$, so $C_2' - f_2 = ${kbps(spare, 0)} \\times \\frac{\\sqrt{${kbps(r2, 0)}}}{\\sqrt{${kbps(r1, 0)}} + \\sqrt{${kbps(r2, 0)}}} = ${kbps(r2 - exam.flows[1], 2)}$ kbps. That leaves $f_2 = ${kbps(exam.flows[1], 2)}$ kbps, and in packets $\\lambda_2 = f_2 / L = ${fmt(exam.rates[1], 2)}$ paq/s, option (a), 228 paq/s.`,
      state: exam2024,
      highlight: 'split',
    },
  ]
  const current = steps[step] ?? { state: exam2024, highlight: 'none' as const }

  return (
    <Column>
      <PageHead tema="03" title="Splitting a flow over two links">
        <MathText>
          {
            'Node A reaches B over two parallel links that already carry background traffic from C to D. How should A split its flow between them to minimize mean packet delay?'
          }
        </MathText>
      </PageHead>

      <Section n="3.1" title="Free capacity">
        <P>
          <MathText>
            {
              "Each bar in the top panel of Fig. 3.1 spans a link's capacity $C_i$. The hatched left segment is fixed C→D traffic $b_i$, leaving "
            }
          </MathText>
          <strong className="font-medium">
            <MathText>{"free capacity $C_i' = C_i - b_i$"}</MathText>
          </strong>
          <MathText>
            {
              ' for the A→B flow. Modeling each link as an M/M/1 queue for packets of mean length $L$, sending bitrate $f_i$ on link $i$ gives a mean delay of'
            }
          </MathText>
        </P>
        <Eq n="3.1">{"T_i = \\frac{L}{C_i' - f_i}"}</Eq>
      </Section>

      <BifurcationFigure state={state} onState={setState} highlight="none" />

      <Section n="3.2" title="Equal marginal delay">
        <P>
          <MathText>
            {
              "The lower panel plots each link's marginal delay, the extra total delay caused by adding one more unit of flow to that link. If two active links sat at different heights, shifting a tiny bit of traffic from the higher curve to the lower curve would reduce the average delay. "
            }
          </MathText>
          <strong className="font-medium">
            At the optimum, every active link meets the same red dashed level.
          </strong>
        </P>
        <Eq n="3.2">
          {
            "\\frac{\\partial}{\\partial f_i}\\left(\\frac{f_i\\,L}{C_i' - f_i}\\right) = \\frac{L\\,C_i'}{(C_i' - f_i)^2} \\quad\\text{equal on every link in use}"
          }
        </Eq>
        <P>
          <MathText>
            {
              "Drag $\\lambda_{AB}$ up from 0. The red level starts at $L/C_1'$, the bottom of link 1's solid blue curve, while link 2's dashed curve begins higher at the dotted line $L/C_2'$. While the red level stays below that dotted line, every bit placed on link 2 would cost more delay than placing it on link 1, so link 2 stays idle until both heights meet at the threshold flow $f_u$."
            }
          </MathText>
        </P>
        <Eq n="3.3">
          {
            "\\frac{L\\,C_1'}{(C_1' - f_u)^2} = \\frac{L}{C_2'} \\quad\\Longrightarrow\\quad f_u = C_1' - \\sqrt{C_1'\\,C_2'}"
          }
        </Eq>
        <P>
          <MathText>
            {
              'Once total flow $f$ crosses $f_u$, both links share the load. Combining the equal-level condition with $f_1 + f_2 = f$ leaves each link with '
            }
          </MathText>
          <strong className="font-medium">
            <MathText>
              {"spare capacity proportional to $\\sqrt{C_i'}$"}
            </MathText>
          </strong>
          <MathText>{'.'}</MathText>
        </P>
        <Eq n="3.4">
          {
            "C_i' - f_i = \\left(C_1' + C_2' - f\\right)\\frac{\\sqrt{C_i'}}{\\sqrt{C_1'} + \\sqrt{C_2'}}"
          }
        </Eq>
        <P>
          <MathText>
            {
              "Background traffic enters these formulas only through $C_i'$. To solve the exam problem below, subtract the C→D load first and then apply the same equations to the remaining free capacities."
            }
          </MathText>
        </P>
      </Section>

      <Section n="3.3" title="Final 2024, questions 6 and 7">
        <Statement source="Final exam, 11 January 2024, Q6 and Q7 (translated)">
          <p className="mt-3 first:mt-0">
            <MathText>
              {
                'Node A splits the traffic from A to B optimally. Of the traffic from C to D, 80% goes over the link of capacity $C_1$ and the rest over $C_2$. Interarrival times and packet lengths are exponential, $\\lambda_{CD} = 500$ paq/s, $L_{AB} = L_{CD} = 100$ octets, $C_1 = 1$ Mbps and $C_2 = 0.5$ Mbps.'
              }
            </MathText>
          </p>
          <p className="mt-3 first:mt-0">
            <MathText>
              {
                'Q6. Above which A→B flow are both paths used? (a) 92 Kbps (b) 146 Kbps (c) 125 Kbps (d) 227 Kbps.'
              }
            </MathText>
          </p>
          <p className="mt-3 first:mt-0">
            <MathText>
              {
                'Q7. If $\\lambda_{AB} = 700$ paq/s, what rate goes over $C_2$? (a) 228 paq/s (b) 199 paq/s (c) 265 paq/s (d) 347 paq/s.'
              }
            </MathText>
          </p>
        </Statement>
      </Section>

      <ExamBifurcationFigure
        n="3.2"
        title="The exam network at the selected step"
        state={current.state}
        highlight={current.highlight}
      />

      <Stepper
        steps={steps.map((s) => ({ title: s.title, body: s.body }))}
        active={step}
        onActive={setStep}
      />
    </Column>
  )
}
