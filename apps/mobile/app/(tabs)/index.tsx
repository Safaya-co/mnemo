import { SafeAreaView } from 'react-native-safe-area-context';
import { Text, View, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { getDecks, getCards, getReviewHistory, getSessionHistory, getUser } from '@mnemo/shared/api';
import { calculateStreak, calculateMasteryPercent } from '@mnemo/shared/utils';
import { getNextReviewDate } from '@mnemo/shared/fsrs';
import { supabase } from '../../lib/supabase';
import { useSession } from '../../hooks/useSession';
import type { Card } from '@mnemo/shared/types';

export default function HomeScreen() {
  const { session, loading: sessionLoading } = useSession();
  const userId = session?.user?.id;

  const { data: profile } = useQuery({
    queryKey: ['user', userId],
    queryFn: () => getUser(supabase, userId!),
    enabled: !!userId,
  });

  const { data: decks } = useQuery({
    queryKey: ['decks', userId],
    queryFn: () => getDecks(supabase, userId!),
    enabled: !!userId,
  });

  const { data: allCards } = useQuery({
    queryKey: ['allCards', userId],
    queryFn: () => getCards(supabase, userId!),
    enabled: !!userId,
  });

  const { data: reviews } = useQuery({
    queryKey: ['reviews', userId],
    queryFn: () => getReviewHistory(supabase, userId!, 500),
    enabled: !!userId,
  });

  const { data: sessions } = useQuery({
    queryKey: ['sessions', userId],
    queryFn: () => getSessionHistory(supabase, userId!, 30),
    enabled: !!userId,
  });

  if (sessionLoading || !userId) {
    return (
      <SafeAreaView className="flex-1 bg-gray-50 items-center justify-center">
        <ActivityIndicator color="#6366f1" size="large" />
      </SafeAreaView>
    );
  }

  const reviewDates = (reviews ?? []).map((r) => new Date(r.reviewed_at));
  const streak = calculateStreak(reviewDates);
  const mastery = calculateMasteryPercent(allCards ?? []);

  const now = new Date();
  const dueCards = (allCards ?? []).filter((c) => {
    if (!c.fsrs_state || c.fsrs_state.reps === 0) return true;
    return getNextReviewDate(c.fsrs_state).getTime() <= now.getTime();
  });
  const dueCount = dueCards.length;

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todaySessions = (sessions ?? []).filter(
    (s) => new Date(s.started_at).getTime() >= todayStart.getTime(),
  );
  const todayReviewed = todaySessions.reduce((sum, s) => sum + s.cards_reviewed, 0);
  const dailyGoal = profile?.daily_goal ?? 20;
  const goalProgress = dailyGoal > 0 ? Math.min(100, (todayReviewed / dailyGoal) * 100) : 0;

  // Find deck with most due cards for CTA
  const deckDueCounts = (decks ?? []).map((d) => {
    const deckCards = (allCards ?? []).filter((c) => c.deck_id === d.id);
    const due = deckCards.filter((c: Card) => {
      if (!c.fsrs_state || c.fsrs_state.reps === 0) return true;
      return getNextReviewDate(c.fsrs_state).getTime() <= now.getTime();
    }).length;
    return { deck: d, due };
  }).sort((a, b) => b.due - a.due);

  const topDeck = deckDueCounts[0];

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      <ScrollView className="flex-1" contentContainerStyle={{ paddingBottom: 32 }}>
        {/* Header */}
        <View className="px-6 pt-6 pb-2">
          <Text className="text-2xl font-bold text-gray-900">Bonjour 👋</Text>
          <Text className="text-sm text-gray-500 mt-1">
            {todayReviewed >= dailyGoal
              ? 'Objectif atteint, bravo !'
              : `Encore ${Math.max(0, dailyGoal - todayReviewed)} carte${dailyGoal - todayReviewed > 1 ? 's' : ''} pour ton objectif`}
          </Text>
        </View>

        {/* Daily progress */}
        <View className="mx-6 mt-4 bg-white rounded-2xl p-5 border border-gray-100">
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
            <Text className="text-sm font-medium text-gray-700">Objectif du jour</Text>
            <Text className="text-sm text-gray-500">{todayReviewed}/{dailyGoal}</Text>
          </View>
          <View className="w-full bg-gray-100 rounded-full h-3">
            <View
              className="bg-indigo-500 rounded-full h-3"
              style={{ width: `${goalProgress}%` }}
            />
          </View>
        </View>

        {/* Stats grid */}
        <View style={{ flexDirection: 'row', gap: 12, paddingHorizontal: 24, marginTop: 16 }}>
          <StatBadge icon="🔥" label="Streak" value={`${streak}j`} />
          <StatBadge icon="📚" label="À réviser" value={`${dueCount}`} />
          <StatBadge icon="⭐" label="Maîtrise" value={`${mastery}%`} />
        </View>

        {/* CTA */}
        {topDeck && topDeck.due > 0 ? (
          <TouchableOpacity
            onPress={() => router.push(`/review/${topDeck.deck.id}`)}
            activeOpacity={0.85}
            className="mx-6 mt-6 bg-indigo-600 rounded-2xl p-5"
          >
            <Text className="text-white font-bold text-base mb-1">Commencer à réviser</Text>
            <Text className="text-indigo-200 text-sm">
              {topDeck.deck.name} — {topDeck.due} carte{topDeck.due > 1 ? 's' : ''} en attente
            </Text>
          </TouchableOpacity>
        ) : (
          <View className="mx-6 mt-6 bg-emerald-50 rounded-2xl p-5 border border-emerald-200">
            <Text className="text-emerald-700 font-bold text-base mb-1">Tout est à jour ✓</Text>
            <Text className="text-emerald-600 text-sm">Reviens plus tard pour tes prochaines révisions.</Text>
          </View>
        )}

        {/* Deck list */}
        <View className="px-6 mt-8">
          <Text className="text-lg font-bold text-gray-900 mb-4">Mes decks</Text>
          {(decks ?? []).length === 0 ? (
            <View className="bg-white rounded-2xl p-6 border border-gray-100 items-center">
              <Text className="text-gray-400 text-sm">Aucun deck pour l'instant.</Text>
              <TouchableOpacity
                onPress={() => router.push('/deck/new')}
                className="mt-3 bg-indigo-600 px-4 py-2 rounded-xl"
              >
                <Text className="text-white font-semibold text-sm">Créer un deck</Text>
              </TouchableOpacity>
            </View>
          ) : (
            deckDueCounts.map(({ deck, due }) => (
              <TouchableOpacity
                key={deck.id}
                onPress={() => router.push(`/deck/${deck.id}`)}
                activeOpacity={0.8}
                className="bg-white rounded-2xl p-4 border border-gray-100 mb-3"
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <View style={{ flex: 1 }}>
                    <Text className="font-semibold text-gray-900">{deck.name}</Text>
                    {deck.subject ? (
                      <Text className="text-xs text-gray-500 mt-0.5">{deck.subject}</Text>
                    ) : null}
                  </View>
                  {due > 0 ? (
                    <View className="bg-indigo-100 px-3 py-1 rounded-full">
                      <Text className="text-indigo-700 text-xs font-semibold">{due} à réviser</Text>
                    </View>
                  ) : (
                    <Text className="text-emerald-600 text-xs font-medium">À jour ✓</Text>
                  )}
                </View>
              </TouchableOpacity>
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function StatBadge({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <View style={{ flex: 1 }} className="bg-white rounded-2xl p-4 border border-gray-100 items-center">
      <Text style={{ fontSize: 20, marginBottom: 4 }}>{icon}</Text>
      <Text className="text-lg font-bold text-gray-900">{value}</Text>
      <Text className="text-xs text-gray-500 mt-1">{label}</Text>
    </View>
  );
}
