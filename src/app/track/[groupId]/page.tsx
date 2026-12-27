import TrackPage from '../../components/TrackPage'

// Rendered once per group, then served from the CDN.
export const dynamic = 'force-static'
export const generateStaticParams = () => []

export default function Page() {
  return (
    <TrackPage />
  )
}
