import '../global.css';
import { useEffect } from 'react';
import { Stack, router, useSegments } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSession } from '../hooks/useSession';
import { QueryProvider } from '../providers/query-provider';
import { PostHogProvider } from '../providers/posthog-provider';
import { usePostHog } from 'posthog-react-native';

function AuthGuard() {
  const { session, loading } = useSession();
  const segments = useSegments();
  const posthog = usePostHog();

  useEffect(() => {
    if (loading) return;

    const inAuthGroup = segments[0] === '(auth)';

    if (!session && !inAuthGroup) {
      router.replace('/(auth)/login');
    } else if (session && inAuthGroup) {
      router.replace('/(tabs)');
    }

    if (session?.user) {
      posthog?.identify(session.user.id, { email: session.user.email ?? '' });
    }
  }, [session, loading, segments, posthog]);

  return null;
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView className="flex-1">
      <PostHogProvider>
        <QueryProvider>
          <AuthGuard />
          <Stack screenOptions={{ headerShown: false }} />
        </QueryProvider>
      </PostHogProvider>
    </GestureHandlerRootView>
  );
}
