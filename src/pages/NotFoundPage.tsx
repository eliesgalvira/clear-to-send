import { Link } from 'react-router-dom'
import { Column, PageHead } from '@/components/layout/Page.tsx'

export function NotFoundPage() {
  return (
    <Column>
      <PageHead tema="404" title="Page not found">
        <Link to="/">Back to home</Link>
      </PageHead>
    </Column>
  )
}
