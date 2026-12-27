import UpdateGroupForm from '../../components/UpdateGroupForm'

// Rendered once per group, then served from the CDN.
export const dynamic = 'force-static'
export const generateStaticParams = () => []

export default function Page() {
  return (
    <div className="container py-4">
      <h1 className="page-title text-center mb-4">Edit group</h1>
      <UpdateGroupForm />
    </div>
  )
}
