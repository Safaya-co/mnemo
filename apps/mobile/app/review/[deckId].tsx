import { useState, useRef, useCallback, useEffect } from 'react';
import {
  Animated,
  Dimensions,
  TouchableOpacity,
  Pressable,
  Text,
  View,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import {
  getCardsByDeck,
  updateCard,
  createReview,
  createSession,
  endSession,
  getReviewHistory,
  updateUser,
} from '@mnemo/shared/api';
import {
  sortCardsByPriority,
  selectCatchupCards,
  scheduleCard,
  getNextReviewDate,
} from '@mnemo/shared/fsrs';
import { calculateXP, calculateStreak, clozeToQuestion, clozeToAnswer, isClozeText } from '@mnemo/shared/utils';
import { PERF, REVIEW_BUTTON_COLORS, FSRS_DEFAULTS } from '@mnemo/shared/constants';
import { supabase } from '../../lib/supabase';
import { useSession } from '../../hooks/useSession';
import type { Card, ReviewRating } from '@mnemo/shared/types';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

type Phase = 'loading' | 'front' | 'back' | 'done';

type SessionStats = { reviewed: number; correct: number; xp: number };

export default function ReviewScreen() {
  const { deckId } = useLocalSearchParams<{ deckId: string }>();
  const { session, loading: sessionLoading } = useSession();

  const [queue, setQueue] = useState<Card[]>([]);
  const [idx, setIdx] = useState(0);
  const [phase, setPhase] = useState<Phase>('loading');
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [stats, setStats] = useState<SessionStats>({ reviewed: 0, correct: 0, xp: 0 });
  const [isCatchup, setIsCatchup] = useState(false);

  // Card transition (slide left/right between cards)
  const slideAnim = useRef(new Animated.Value(0)).current;
  // Card flip (opacity crossfade front → back)
  const flipAnim = useRef(new Animated.Value(0)).current;

  const userId = session?.user?.id;

  const { data: allCards, isLoading: cardsLoading, isError: cardsError } = useQuery({
    queryKey: ['cards', deckId],
    queryFn: () => getCardsByDeck(supabase, deckId),
    enabled: !!deckId && !sessionLoading,
  });

  // Build queue and create session once cards + session are ready
  useEffect(() => {
    if (sessionLoading || cardsLoading) return;
    if (!allCards || !userId) return;
    if (phase !== 'loading') return;

    const now = new Date();

    // Detect catch-up: count cards with reps > 0 that are overdue by > 1 day
    const overdueCount = allCards.filter((c) => {
      if (!c.fsrs_state || c.fsrs_state.reps === 0) return false;
      return getNextReviewDate(c.fsrs_state).getTime() < now.getTime() - 24 * 60 * 60 * 1000;
    }).length;

    const catchup = overdueCount > FSRS_DEFAULTS.CATCHUP_MAX_CARDS;
    const finalQueue = catchup
      ? selectCatchupCards(allCards, FSRS_DEFAULTS.CATCHUP_MAX_CARDS)
      : sortCardsByPriority(allCards, now);

    setIsCatchup(catchup);

    if (finalQueue.length === 0) {
      setPhase('done');
      return;
    }

    setQueue(finalQueue);

    createSession(supabase, {
      user_id: userId,
      started_at: now.toISOString(),
      ended_at: null,
      cards_reviewed: 0,
      cards_correct: 0,
    })
      .then((s) => setSessionId(s.id))
      .catch(console.error);

    setPhase('front');
  }, [allCards, userId, phase, sessionLoading, cardsLoading]);

  const currentCard = queue[idx];

  // Flip front → back
  const flip = useCallback(() => {
    if (phase !== 'front') return;
    Animated.timing(flipAnim, {
      toValue: 1,
      duration: PERF.CARD_TRANSITION_MS - 20,
      useNativeDriver: true,
    }).start(() => setPhase('back'));
  }, [phase, flipAnim]);

  // Submit a rating and advance to next card
  const rate = useCallback(
    (rating: ReviewRating) => {
      if (!currentCard || !userId || phase !== 'back') return;

      const reviewedAt = new Date();
      const newFsrsState = scheduleCard(currentCard, rating, reviewedAt);
      const isCorrect = rating !== 'again';
      const xp = calculateXP(currentCard, rating);

      // Fire-and-forget API calls (optimistic)
      updateCard(supabase, currentCard.id, { fsrs_state: newFsrsState }).catch(console.error);

      createReview(supabase, {
        card_id: currentCard.id,
        user_id: userId,
        rating,
        scheduled_at: currentCard.fsrs_state
          ? getNextReviewDate(currentCard.fsrs_state).toISOString()
          : reviewedAt.toISOString(),
        reviewed_at: reviewedAt.toISOString(),
        fsrs_state: newFsrsState,
      }).catch(console.error);

      const newStats: SessionStats = {
        reviewed: stats.reviewed + 1,
        correct: stats.correct + (isCorrect ? 1 : 0),
        xp: stats.xp + xp,
      };
      setStats(newStats);

      const isLast = idx >= queue.length - 1;

      if (isLast) {
        if (sessionId) {
          endSession(supabase, sessionId, newStats.reviewed, newStats.correct).catch(
            console.error,
          );
        }
        // Update streak
        if (userId) {
          getReviewHistory(supabase, userId, 500)
            .then((revs) => {
              const streak = calculateStreak(revs.map((r) => new Date(r.reviewed_at)));
              return updateUser(supabase, userId, { streak_count: streak });
            })
            .catch(console.error);
        }
        setPhase('done');
        return;
      }

      // Slide out current card, slide in next
      Animated.timing(slideAnim, {
        toValue: -SCREEN_WIDTH,
        duration: 120,
        useNativeDriver: true,
      }).start(() => {
        setIdx((i) => i + 1);
        flipAnim.setValue(0);
        setPhase('front');
        slideAnim.setValue(SCREEN_WIDTH);
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 150,
          useNativeDriver: true,
        }).start();
      });
    },
      [currentCard, userId, phase, stats, idx, queue.length, sessionId, slideAnim, flipAnim],
  );

  // Opacity interpolations for front/back crossfade
  const frontOpacity = flipAnim.interpolate({
    inputRange: [0, 0.45, 0.55, 1],
    outputRange: [1, 0, 0, 0],
  });
  const backOpacity = flipAnim.interpolate({
    inputRange: [0, 0.45, 0.55, 1],
    outputRange: [0, 0, 1, 1],
  });

  if (cardsLoading || sessionLoading || phase === 'loading') {
    return (
      <SafeAreaView className="flex-1 bg-indigo-50 items-center justify-center">
        <ActivityIndicator color="#4f46e5" size="large" />
      </SafeAreaView>
    );
  }

  if (cardsError) {
    return (
      <SafeAreaView className="flex-1 bg-indigo-50 items-center justify-center px-6">
        <Text className="text-red-500 text-base text-center mb-4">
          Impossible de charger les cartes.
        </Text>
        <TouchableOpacity onPress={() => router.back()} className="bg-indigo-600 px-6 py-3 rounded-2xl">
          <Text className="text-white font-semibold">Retour</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  if (phase === 'done') {
    return <SessionDoneScreen stats={stats} onBack={() => router.back()} />;
  }

  if (!currentCard) return null;

  return (
    <SafeAreaView className="flex-1 bg-indigo-50">
      {/* Header: progress bar */}
      <View className="flex-row items-center px-6 pt-4 pb-2">
        <TouchableOpacity onPress={() => router.back()} className="mr-4 p-1">
          <Text className="text-indigo-600 text-lg">✕</Text>
        </TouchableOpacity>
        <View className="flex-1 bg-gray-200 rounded-full h-2">
          <View
            className="bg-indigo-500 rounded-full h-2"
            style={{ width: `${(idx / queue.length) * 100}%` }}
          />
        </View>
        <Text className="text-gray-500 text-sm ml-3">
          {idx + 1}/{queue.length}
        </Text>
      </View>

      {/* Catch-up notice — no guilt */}
      {isCatchup ? (
        <View className="mx-6 mt-2 bg-blue-50 border border-blue-200 rounded-xl px-4 py-2">
          <Text className="text-blue-600 text-sm text-center">
            Sélection des cartes les plus importantes — bonne session !
          </Text>
        </View>
      ) : null}

      {/* Card area with slide transition */}
      <Animated.View
        style={{
          flex: 1,
          marginHorizontal: 24,
          marginVertical: 16,
          transform: [{ translateX: slideAnim }],
        }}
      >
        {/* Front face */}
        <Animated.View
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            opacity: frontOpacity,
          }}
        >
          <Pressable
            onPress={flip}
            style={{ flex: 1 }}
            className="bg-white rounded-3xl items-center justify-center p-8"
          >
            <Text className="text-xs font-semibold text-indigo-400 uppercase tracking-widest mb-8">
              Recto
            </Text>
            <Text className="text-xl font-medium text-gray-900 text-center leading-8">
              {isClozeText(currentCard.front) ? clozeToQuestion(currentCard.front) : currentCard.front}
            </Text>
            <Text className="text-sm text-gray-400 mt-10">Appuie pour voir la réponse</Text>
          </Pressable>
        </Animated.View>

        {/* Back face */}
        <Animated.View
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            opacity: backOpacity,
          }}
        >
          <View style={{ flex: 1 }} className="bg-white rounded-3xl p-8">
            <Text className="text-xs font-semibold text-indigo-400 uppercase tracking-widest mb-4">
              Recto
            </Text>
            <Text className="text-base text-gray-500 mb-6">
              {isClozeText(currentCard.front) ? clozeToQuestion(currentCard.front) : currentCard.front}
            </Text>
            <View className="h-px bg-gray-100 mb-6" />
            <Text className="text-xs font-semibold text-emerald-500 uppercase tracking-widest mb-4">
              Verso
            </Text>
            <Text className="text-xl font-medium text-gray-900 leading-8">
              {isClozeText(currentCard.front) ? clozeToAnswer(currentCard.front).replace(/\*\*(.+?)\*\*/g, '$1') : currentCard.back}
            </Text>
          </View>
        </Animated.View>
      </Animated.View>

      {/* Rating buttons */}
      {phase === 'back' ? (
        <View
          style={{ flexDirection: 'row', paddingHorizontal: 24, paddingBottom: 32, gap: 10 }}
        >
          <RatingButton label="Pas su" color={REVIEW_BUTTON_COLORS.again} onPress={() => rate('again')} />
          <RatingButton label="Hésité" color={REVIEW_BUTTON_COLORS.hard} onPress={() => rate('hard')} />
          <RatingButton label="Su ✓" color={REVIEW_BUTTON_COLORS.good} onPress={() => rate('good')} />
        </View>
      ) : null}
    </SafeAreaView>
  );
}

function RatingButton({
  label,
  color,
  onPress,
}: {
  label: string;
  color: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.8}
      style={{ flex: 1, backgroundColor: color, paddingVertical: 16, borderRadius: 16, alignItems: 'center' }}
    >
      <Text style={{ color: '#fff', fontWeight: '700', fontSize: 15 }}>{label}</Text>
    </TouchableOpacity>
  );
}

function SessionDoneScreen({
  stats,
  onBack,
}: {
  stats: SessionStats;
  onBack: () => void;
}) {
  const percent =
    stats.reviewed > 0 ? Math.round((stats.correct / stats.reviewed) * 100) : 0;

  const message =
    percent >= 80
      ? 'Excellent travail, continue comme ça !'
      : percent >= 50
        ? 'Bien joué — la régularité fait tout.'
        : 'Chaque révision compte. À bientôt !';

  return (
    <SafeAreaView className="flex-1 bg-indigo-50 items-center justify-center px-6">
      <View className="bg-white rounded-3xl p-8 w-full items-center">
        <Text style={{ fontSize: 48, marginBottom: 12 }}>🎉</Text>
        <Text className="text-2xl font-bold text-gray-900 mb-2">Session terminée !</Text>
        <Text className="text-gray-500 text-base mb-8 text-center">{message}</Text>

        <View style={{ flexDirection: 'row', gap: 24, marginBottom: 32 }}>
          <StatBadge label="Cartes" value={stats.reviewed} />
          <StatBadge label="Correctes" value={`${percent}%`} />
          <StatBadge label="XP" value={`+${stats.xp}`} />
        </View>

        <TouchableOpacity
          onPress={onBack}
          activeOpacity={0.85}
          className="bg-indigo-600 w-full py-4 rounded-2xl items-center"
        >
          <Text className="text-white font-bold text-base">Retour au deck</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

function StatBadge({ label, value }: { label: string; value: string | number }) {
  return (
    <View style={{ alignItems: 'center' }}>
      <Text className="text-2xl font-bold text-indigo-600">{value}</Text>
      <Text className="text-xs text-gray-500 mt-1">{label}</Text>
    </View>
  );
}
