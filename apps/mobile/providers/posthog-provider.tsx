import { PostHogProvider as PHProvider } from 'posthog-react-native';

const POSTHOG_KEY = process.env['EXPO_PUBLIC_POSTHOG_KEY'];
const POSTHOG_HOST = process.env['EXPO_PUBLIC_POSTHOG_HOST'];

export function PostHogProvider({ children }: { children: React.ReactNode }) {
  if (!POSTHOG_KEY) {
    return <>{children}</>;
  }

  return (
    <PHProvider
      apiKey={POSTHOG_KEY}
      options={{
        host: POSTHOG_HOST || 'https://eu.posthog.com',
      }}
      autocapture
    >
      {children}
    </PHProvider>
  );
}
