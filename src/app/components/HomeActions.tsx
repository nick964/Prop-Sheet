'use client'

import Link from 'next/link'
import { FiArrowRight } from 'react-icons/fi'
import { useSession } from '@/lib/auth'
import s from './HomePage.module.css'

export default function HomeActions() {
  const { user } = useSession()

  return (
    <div className={s.actions}>
      <Link className="action" href={user ? '/profile' : '/signup?next=/create-group'}>
        {user ? 'My groups' : 'Create a group'} <FiArrowRight />
      </Link>
      <Link className="action secondary" href="/practice">
        Try a practice sheet
      </Link>
    </div>
  )
}
