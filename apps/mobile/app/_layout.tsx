import '../global.css';
import { useEffect } from 'react';
import { Stack, router, useSegments } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSession } from '../hooks/useSession';
import { QueryProvider } from '../providers/query-provider';

function AuthGuard() {
  const { session, loading } = useSession();
  const segments = useSegments();

  useEffect(() => {
    if (loading) return;

    const inAuthGroup = segments[0] === '(auth)';

    if (!session && !inAuthGroup) {
      router.replace('/(auth)/login');
    } else if (session && inAuthGroup) {
      router.replace('/(tabs)');
    }
  }, [session, loading, segments]);

  return null;
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView className="flex-1">
      <QueryProvider>
        <AuthGuard />
        <Stack screenOptions={{ headerShown: false }} />
      </QueryProvider>
    </GestureHandlerRootView>
  );
}
