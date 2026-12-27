import next from 'eslint-config-next/core-web-vitals'

const config = [
  ...next,
  // Drafts live in localStorage, which can only be read after the page has loaded.
  { files: ['src/app/components/SubmitForm.tsx'], rules: { 'react-hooks/set-state-in-effect': 'off' } },
  { ignores: ['.next/**', 'next-env.d.ts'] },
]
export default config
