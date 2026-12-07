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
            "Node A sends a flow to B and has two links to reach it. Both already carry traffic from C to D. The question is how much of A's flow to put on each link so that A's packets spend the least time on average."
          }
        </MathText>
      </PageHead>

      <Section n="3.1" title="Free capacity">
        <P>
          <MathText>
            {
              "The top panel draws each link as a bar as long as its capacity. The hatched part is the C→D traffic $b_i$, which A cannot move. What remains, $C_i' = C_i - b_i$, is what the A→B flow can use. With Poisson arrivals and exponential lengths each link is an M/M/1 queue, and a packet of mean length $L$ that crosses link $i$ while A sends $f_i$ over it is delayed on average"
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
              'The lower panel plots, for each link, how much the total delay grows when one more unit of flow goes onto it. If two links in use sat at different heights, moving a little flow from the higher one to the lower one would cut the delay. So at the optimum every link in use sits at the same height, the red dashed level.'
            }
          </MathText>
        </P>
        <Eq n="3.2">
          {
            "\\frac{\\partial}{\\partial f_i}\\left(\\frac{f_i\\,L}{C_i' - f_i}\\right) = \\frac{L\\,C_i'}{(C_i' - f_i)^2} \\quad\\text{equal on every link in use}"
          }
        </Eq>
        <P>
          <MathText>
            {
              "Raise $\\lambda_{AB}$ from 0. The level starts where the lower curve starts, $L/C_1'$, the delay of one packet on the empty faster link. Link 2's curve starts higher, at $L/C_2'$, so while the level is below that point any flow on link 2 would cost more than the same flow on link 1, and link 2 stays empty. It joins when the two heights meet:"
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
              'Above $f_u$ both links carry flow. Solving the equal-height condition together with $f_1 + f_2 = f$ leaves each link a spare capacity proportional to the square root of its free capacity:'
            }
          </MathText>
        </P>
        <Eq n="3.4">
          {
            "C_i' - f_i = \\left(C_1' + C_2' - f\\right)\\frac{\\sqrt{C_i'}}{\\sqrt{C_1'} + \\sqrt{C_2'}}"
          }
        </Eq>
        <P>
          <MathText>
            {
              "The background traffic enters only through $C_i'$. In the exam question below that means computing the free capacities first and then using the formulas as if the C→D traffic were not there."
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
