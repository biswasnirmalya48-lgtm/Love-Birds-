import {ClerkProvider} from '@clerk/react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

const publishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY as
  | string
  | undefined;

if (!publishableKey) {
  throw new Error(
    'Add VITE_CLERK_PUBLISHABLE_KEY to your env file (run: npx clerk env pull)'
  );
}

createRoot(document.getElementById('root')!).render(
  <ClerkProvider
    publishableKey={publishableKey}
    afterSignOutUrl="/"
    signInFallbackRedirectUrl="/"
    signUpFallbackRedirectUrl="/"
  >
    <App />
  </ClerkProvider>
);
