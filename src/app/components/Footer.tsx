import Link from 'next/link'

export default function Footer() {
  return (
    <footer className="wrap site-foot">
      <a href="mailto:nickr964@gmail.com">© Nick Robinson</a>
      <Link href="/terms">Terms</Link>
      <Link href="/privacypolicy">Privacy</Link>
    </footer>
  )
}
