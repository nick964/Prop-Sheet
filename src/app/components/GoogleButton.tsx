'use client'

import { FaGoogle } from 'react-icons/fa'
import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth'
import { clientAuth } from '@/lib/firebase'
import { authMessage } from './authMessage'
import styles from './Forms.module.css'

export default function GoogleButton({ done, fail }: { done: () => void; fail: (message: string) => void }) {
  async function logIn() {
    fail('')
    try {
      await signInWithPopup(clientAuth(), new GoogleAuthProvider())
      done()
    } catch (error) {
      fail(authMessage(error))
    }
  }
  return (
    <>
      <div className={styles.divider}>
        <span className={styles.dividerText}>or continue with</span>
      </div>
      <div className={styles.socialButtons}>
        <button type="button" onClick={logIn} className={`${styles.socialButton} ${styles.google}`}>
          <FaGoogle /> Continue with Google
        </button>
      </div>
    </>
  )
}
