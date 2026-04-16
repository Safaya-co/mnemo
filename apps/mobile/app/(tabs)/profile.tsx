import { SafeAreaView } from 'react-native-safe-area-context';
import { Text, View, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { getCards, getReviewHistory, getSessionHistory, getUser } from '@mnemo/shared/api';
import { calculateStreak, calculateMasteryPercent, formatDate } from '@mnemo/shared/utils';
import { supabase } from '../../lib/supabase';
import { useSession } from '../../hooks/useSession';

export default function ProfileScreen() {
  const { session } = useSession();
  const userId = session?.user?.id;

  const { data: profile } = useQuery({
    queryKey: ['user', userId],
    queryFn: () => getUser(supabase, userId!),
    enabled: !!userId,
  });

  const { data: allCards } = useQuery({
    queryKey: ['allCards', userId],
    queryFn: () => getCards(supabase, userId!),
    enabled: !!userId,
  });

  const { data: reviews } = useQuery({
    queryKey: ['reviews', userId],
    queryFn: () => getReviewHistory(supabase, userId!, 2000),
    enabled: !!userId,
  });

  const { data: sessions } = useQuery({
    queryKey: ['sessions', userId],
    queryFn: () => getSessionHistory(supabase, userId!, 30),
    enabled: !!userId,
  });

  if (!userId) {
    return (
      <SafeAreaView className="flex-1 bg-gray-50 items-center justify-center">
        <ActivityIndicator color="#6366f1" size="large" />
      </SafeAreaView>
    );
  }

  const reviewDates = (reviews ?? []).map((r) => new Date(r.reviewed_at));
  const streak = calculateStreak(reviewDates);
  const mastery = calculateMasteryPercent(allCards ?? []);
  const totalReviews = (reviews ?? []).length;

  const totalSessionCards = (sessions ?? []).reduce((a, s) => a + s.cards_reviewed, 0);
  const totalSessionCorrect = (sessions ?? []).reduce((a, s) => a + s.cards_correct, 0);
  const retention = totalSessionCards > 0
    ? Math.round((totalSessionCorrect / totalSessionCards) * 100)
    : 0;

  async function handleLogout() {
    await supabase.auth.signOut();
    router.replace('/(auth)/login');
  }

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      <ScrollView className="flex-1" contentContainerStyle={{ paddingBottom: 40 }}>
        {/* Header */}
        <View className="px-6 pt-6 pb-2">
          <Text className="text-2xl font-bold text-gray-900">Profil</Text>
          <Text className="text-sm text-gray-500 mt-1">{session.user.email}</Text>
        </View>

        {/* Stats grid */}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingHorizontal: 24, marginTop: 16 }}>
          <StatCard icon="🔥" value={`${streak}`} label={`jour${streak > 1 ? 's' : ''} de streak`} />
          <StatCard icon="📊" value={`${totalReviews}`} label="révisions totales" />
          <StatCard icon="🎯" value={`${retention}%`} label="taux de rétention" />
          <StatCard icon="⭐" value={`${mastery}%`} label="maîtrise globale" />
        </View>

        {/* Recent sessions */}
        <View className="px-6 mt-8">
          <Text className="text-lg font-bold text-gray-900 mb-4">Sessions récentes</Text>
          {(sessions ?? []).length === 0 ? (
            <View className="bg-white rounded-2xl p-6 border border-gray-100 items-center">
              <Text className="text-gray-400 text-sm">Aucune session pour l'instant.</Text>
            </View>
          ) : (
            (sessions ?? []).slice(0, 10).map((s) => {
              const pct = s.cards_reviewed > 0 ? Math.round((s.cards_correct / s.cards_reviewed) * 100) : 0;
              return (
                <View key={s.id} className="bg-white rounded-2xl p-4 border border-gray-100 mb-3">
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <View>
                      <Text className="text-sm font-medium text-gray-900">{formatDate(new Date(s.started_at))}</Text>
                      <Text className="text-xs text-gray-500 mt-0.5">{s.cards_reviewed} cartes révisées</Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text
                        className={`text-sm font-bold ${pct >= 80 ? 'text-emerald-600' : pct >= 50 ? 'text-amber-600' : 'text-red-500'}`}
                      >
                        {pct}%
                      </Text>
                      <Text className="text-xs text-gray-400">correctes</Text>
                    </View>
                  </View>
                </View>
              );
            })
          )}
        </View>

        {/* Settings */}
        <View className="px-6 mt-8">
          <Text className="text-lg font-bold text-gray-900 mb-4">Paramètres</Text>
          <View className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
            <View className="p-4 border-b border-gray-100">
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text className="text-sm text-gray-700">Objectif quotidien</Text>
                <Text className="text-sm font-semibold text-gray-900">{profile?.daily_goal ?? 20} cartes</Text>
              </View>
            </View>
            <View className="p-4">
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text className="text-sm text-gray-700">Date d'examen</Text>
                <Text className="text-sm font-semibold text-gray-900">
                  {profile?.exam_date ? formatDate(new Date(profile.exam_date)) : 'Non définie'}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Logout */}
        <View className="px-6 mt-8">
          <TouchableOpacity
            onPress={handleLogout}
            activeOpacity={0.8}
            className="bg-white border border-red-200 rounded-2xl py-4 items-center"
          >
            <Text className="text-red-600 font-semibold text-base">Se déconnecter</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function StatCard({ icon, value, label }: { icon: string; value: string; label: string }) {
  return (
    <View style={{ width: '47%' }} className="bg-white rounded-2xl p-4 border border-gray-100 items-center">
      <Text style={{ fontSize: 20, marginBottom: 4 }}>{icon}</Text>
      <Text className="text-xl font-bold text-gray-900">{value}</Text>
      <Text className="text-xs text-gray-500 mt-1 text-center">{label}</Text>
    </View>
  );
}
