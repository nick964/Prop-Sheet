import SubmitPage from '../../components/SubmitPage'

// Rendered once per group, then served from the CDN.
export const dynamic = 'force-static'
export const generateStaticParams = () => []

export default function Page() {
  return (
    <SubmitPage />
  )
}
