import '../global.css';
import { useEffect } from 'react';
import { Stack, router, useSegments } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { MMKV } from 'react-native-mmkv';
import { useSession } from '../hooks/useSession';
import { QueryProvider } from '../providers/query-provider';
import { PostHogProvider } from '../providers/posthog-provider';
import { usePostHog } from 'posthog-react-native';

const storage = new MMKV({ id: 'supabase-auth' });

function AuthGuard() {
  const { session, loading } = useSession();
  const segments = useSegments();
  const posthog = usePostHog();

  useEffect(() => {
    if (loading) return;

    const inAuthGroup = segments[0] === '(auth)';
    const inOnboarding = segments[0] === 'onboarding';

    if (!session && !inAuthGroup) {
      router.replace('/(auth)/login');
    } else if (session && inAuthGroup) {
      const completed = storage.getString(`onboarding_completed_${session.user.id}`);
      if (completed) {
        router.replace('/(tabs)');
      } else {
        router.replace('/onboarding');
      }
    } else if (session && !inOnboarding) {
      const completed = storage.getString(`onboarding_completed_${session.user.id}`);
      if (!completed && segments[0] === '(tabs)') {
        router.replace('/onboarding');
      }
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
