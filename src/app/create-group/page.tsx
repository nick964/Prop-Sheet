import GroupForm from '../components/group-form'

export const metadata = { title: 'Create a group | PropSheet' }

export default function Page() {
  return (
    <div className="container py-4">
      <div className="text-center mb-4">
        <h1 className="page-title">Create a group</h1>
        <p className="text-muted">Invite friends to make picks and follow the scores together.</p>
      </div>
      <GroupForm />
    </div>
  )
}
