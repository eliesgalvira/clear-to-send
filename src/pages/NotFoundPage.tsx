import { Link } from 'react-router-dom'
import { Column, PageHead } from '@/components/layout/Page.tsx'

export function NotFoundPage() {
  return (
    <Column>
      <PageHead tema="404" title="No page at this address">
        <Link to="/">Back to the start</Link>
      </PageHead>
    </Column>
  )
}
