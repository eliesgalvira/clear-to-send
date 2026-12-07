// Random multiple access. G is the offered load in transmissions (or channel
// senses, for CSMA) per packet transmission time, new packets plus retries.
// a = τ / T is the propagation delay in units of the transmission time.

export const pureAloha = (G: number) => G * Math.exp(-2 * G)
export const slottedAloha = (G: number) => G * Math.exp(-G)

/** Unslotted non-persistent CSMA (Kleinrock and Tobagi). */
export function npCsma(G: number, a: number): number {
  const e = Math.exp(-a * G)
  return (G * e) / (G * (1 + 2 * a) + e)
}

/** Channel senses per successful packet, G/S, for non-persistent CSMA. */
export function npCsmaSensesPerSuccess(G: number, a: number): number {
  return G * (1 + 2 * a) * Math.exp(a * G) + 1
}

/** Transmissions per success: a sensed-idle transmission survives with e^{-aG}. */
export function npCsmaTransmissionsPerSuccess(G: number, a: number): number {
  return Math.exp(a * G)
}

/** Senses that found the channel busy (blocks), per successful packet. */
export function npCsmaBlocksPerSuccess(G: number, a: number): number {
  return npCsmaSensesPerSuccess(G, a) - npCsmaTransmissionsPerSuccess(G, a)
}

/** Probability that a transmission (pure or slotted Aloha) succeeds. */
export const pureAlohaSuccess = (G: number) => Math.exp(-2 * G)
export const slottedAlohaSuccess = (G: number) => Math.exp(-G)

/**
 * Mean service time of Aloha with acknowledgements. A successful cycle costs
 * T + ack; a failed one costs T + timeout + mean back-off (uniform 0..backoffMax).
 * All times in units of T, result in the same unit as T.
 */
export function alohaServiceTime(opts: {
  T: number
  success: number
  ack: number
  timeout: number
  backoffMax: number
}): number {
  const { T, success, ack, timeout, backoffMax } = opts
  const failuresPerSuccess = 1 / success - 1
  return T * (1 + ack) + failuresPerSuccess * T * (1 + timeout + backoffMax / 2)
}

/** Load G that maximizes S. */
export const peaks = {
  pureAloha: { G: 0.5, S: 1 / (2 * Math.E) },
  slottedAloha: { G: 1, S: 1 / Math.E },
}
