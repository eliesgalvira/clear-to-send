import { Route, Routes } from 'react-router-dom'
import { SiteHeader } from '@/components/layout/SiteHeader.tsx'
import { SiteFooter } from '@/components/layout/SiteFooter.tsx'
import { HomePage } from '@/pages/HomePage.tsx'
import { QueuesPage } from '@/pages/QueuesPage.tsx'
import { NetworksPage } from '@/pages/NetworksPage.tsx'
import { AccessPage } from '@/pages/AccessPage.tsx'
import { NotFoundPage } from '@/pages/NotFoundPage.tsx'

export function App() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/queues" element={<QueuesPage />} />
          <Route path="/networks" element={<NetworksPage />} />
          <Route path="/access" element={<AccessPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <SiteFooter />
    </div>
  )
}
