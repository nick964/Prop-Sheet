import SubmitForm from '../components/SubmitForm'
import { practice } from '../components/practice'

export const metadata = { title: 'Practice Super Bowl Prop Sheet | PropSheet' }

export default function PracticePage() {
  return <SubmitForm data={practice} draftKey="practice-lix" />
}
