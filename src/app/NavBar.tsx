'use client'

import Link from 'next/link'
import Image from 'next/image'
import { usePathname, useRouter } from 'next/navigation'
import { useState } from 'react'
import { FiUsers, FiClipboard, FiMenu, FiX, FiLogOut, FiSettings } from 'react-icons/fi'
import { LuTrophy } from 'react-icons/lu'
import { useSession } from '@/lib/auth'

export default function NavBar() {
  const path = usePathname()
  const router = useRouter()
  const { user, loading, logOut } = useSession()
  const leave = () => logOut().then(() => router.push('/'))
  const [open, setOpen] = useState(false)
  const links = [
    {
      name: user ? 'Practice' : 'Prop sheet',
      href: '/',
      icon: FiClipboard,
      active: path === '/',
    },
    {
      name: 'My groups',
      href: '/profile',
      icon: FiUsers,
      active: /^\/(profile|create-group|update-group|track|submit)/.test(path),
    },
    {
      name: 'Leaderboard',
      href: '/global-leaderboard',
      icon: LuTrophy,
      active: path === '/global-leaderboard',
    },
  ]
  if (user?.admin)
    links.push({ name: 'Admin', href: '/admin', icon: FiSettings, active: path.startsWith('/admin') })

  return (
    <header
      className="site-head"
      onKeyDown={(e) => {
        if (e.key === 'Escape') setOpen(false)
      }}
    >
      <div
        className="wrap head-inner"
        onClick={(e) => {
          if ((e.target as Element).closest('a')) setOpen(false)
        }}
      >
        <Link href="/" className="brand">
          <Image alt="" src="/images/mark.svg" width={44} height={42} priority />
          PropSheet
        </Link>
        <nav id="navigation" aria-label="Main" className={open ? 'expanded' : ''}>
          {links.map(({ name, href, icon: Icon, active }) => (
            <Link key={href} href={href} aria-current={active ? 'page' : undefined}>
              <Icon />
              {name}
            </Link>
          ))}
          <Link className="mobile-only" href="/create-group">
            Create group
          </Link>
          {user ? (
            <button className="mobile-only" onClick={leave}>
              <FiLogOut /> Log out
            </button>
          ) : (
            <Link href="/signup" className="mobile-only">
              Sign up
            </Link>
          )}
        </nav>
        <div className="account">
          {user ? (
            <>
              <Link className="username" href="/profile">
                {user.name}
              </Link>
              <button
                className="desktop-only"
                aria-label="Log out"
                onClick={leave}
              >
                <FiLogOut size={19} />
              </button>
            </>
          ) : loading ? null : (
            <>
              <Link href="/login">Log in</Link>
              <Link className="action dark desktop-only" href="/signup">
                Sign up
              </Link>
            </>
          )}
          <button
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            aria-controls="navigation"
            className="mobile-only"
            onClick={() => setOpen(!open)}
          >
            {open ? <FiX /> : <FiMenu />}
          </button>
        </div>
      </div>
    </header>
  )
}
