export type SiteRoute = {
  path: string
  tema: string
  label: string
  title: string
  topics: string
  status: 'available' | 'soon'
}

export const siteRoutes: readonly SiteRoute[] = [
  {
    path: '/traffic',
    tema: '01',
    label: 'Traffic',
    title: "Traffic, rates and Little's law",
    topics:
      'Offered load, service time from length and capacity, Poisson arrivals, histograms as densities',
    status: 'soon',
  },
  {
    path: '/queues',
    tema: '02',
    label: 'Queues',
    title: 'One birth-death chain, five queueing systems',
    topics:
      'M/M/1, M/M/m and Erlang C, M/M/1/K, M/M/m/m and Erlang B, M/M/m/K, the wait at zero',
    status: 'available',
  },
  {
    path: '/networks',
    tema: '03',
    label: 'Networks',
    title: 'Splitting a flow over two links',
    topics:
      'Residual capacity, equal marginal delay, the threshold flow, Final 2024 Q6 and Q7',
    status: 'available',
  },
  {
    path: '/access',
    tema: '04',
    label: 'Access',
    title: 'Sharing one channel at random',
    topics:
      'Pure and slotted Aloha, non-persistent CSMA, senses and blocks per success',
    status: 'available',
  },
]
