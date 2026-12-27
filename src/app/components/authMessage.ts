const messages: Record<string, string> = {
  'auth/invalid-credential': 'Invalid email or password.',
  'auth/wrong-password': 'Invalid email or password.',
  'auth/user-not-found': 'Invalid email or password.',
  'auth/email-already-in-use': 'You already have an account with this email. Log in instead.',
  'auth/account-exists-with-different-credential': 'You already have an account with this email. Log in with your password.',
  'auth/weak-password': 'Choose a password with at least 6 characters.',
  'auth/invalid-email': 'Enter a valid email address.',
  'auth/quota-exceeded': 'We can’t send more login emails right now. Use Google or a password instead.',
  'auth/operation-not-allowed': 'This way of logging in isn’t available. Use Google or a password instead.',
  'auth/too-many-requests': 'Too many attempts. Wait a few minutes and try again.',
  'auth/network-request-failed': 'Couldn’t connect. Check your connection and try again.',
  'auth/popup-blocked': 'Your browser blocked the Google window. Allow pop-ups and try again.',
}

/** Empty when the person simply closed the Google window. */
export function authMessage(error: unknown) {
  const code = (error as { code?: string })?.code ?? ''
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return ''
  return messages[code] ?? 'Something went wrong. Please try again.'
}
