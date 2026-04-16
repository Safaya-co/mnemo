import { useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text, View, TouchableOpacity, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { MMKV } from 'react-native-mmkv';
import { useSession } from '../../hooks/useSession';
import { supabase } from '../../lib/supabase';
import { updateUser } from '@mnemo/shared/api';
import { DAILY_GOAL_OPTIONS, DAILY_GOAL_DEFAULT } from '@mnemo/shared/constants';

const storage = new MMKV({ id: 'supabase-auth' });

const SUBJECTS = [
  'UE1 — Chimie / Biochimie',
  'UE2 — Biologie cellulaire',
  'UE3 — Physique / Biophysique',
  'UE4 — Biostatistiques',
  'UE5 — Anatomie',
  'UE6 — Pharmacologie',
  'UE7 — SSH',
  'Autre',
];

const EXAM_DATES = [
  { label: 'Juin 2026', value: '2026-06-15' },
  { label: 'Décembre 2026', value: '2026-12-15' },
  { label: 'Juin 2027', value: '2027-06-15' },
  { label: 'Plus tard', value: null },
] as const;

export default function OnboardingScreen() {
  const { session } = useSession();
  const [step, setStep] = useState(0);
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);
  const [dailyGoal, setDailyGoal] = useState<number>(DAILY_GOAL_DEFAULT);
  const [examDate, setExamDate] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const userId = session?.user?.id;

  function toggleSubject(subject: string) {
    setSelectedSubjects((prev) =>
      prev.includes(subject) ? prev.filter((s) => s !== subject) : [...prev, subject],
    );
  }

  async function handleFinish() {
    if (!userId) return;
    setSaving(true);
    try {
      await updateUser(supabase, userId, {
        daily_goal: dailyGoal,
        exam_date: examDate,
      });
    } catch {
      // Silently continue — preferences will use defaults
    }
    storage.set(`onboarding_completed_${userId}`, 'true');
    setSaving(false);
    router.replace('/(tabs)');
  }

  return (
    <SafeAreaView className="flex-1 bg-white">
      {/* Progress dots */}
      <View style={{ flexDirection: 'row', justifyContent: 'center', paddingTop: 24, paddingBottom: 16, gap: 8 }}>
        {[0, 1, 2].map((i) => (
          <View
            key={i}
            style={{ width: 10, height: 10, borderRadius: 5 }}
            className={i === step ? 'bg-indigo-600' : i < step ? 'bg-indigo-300' : 'bg-gray-200'}
          />
        ))}
      </View>

      {step === 0 && (
        <View className="flex-1 px-6">
          <Text className="text-2xl font-bold text-gray-900 mb-2">Qu'est-ce que tu révises ?</Text>
          <Text className="text-sm text-gray-500 mb-6">
            Choisis tes matières pour personnaliser ton expérience.
          </Text>
          <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
            {SUBJECTS.map((subject) => {
              const selected = selectedSubjects.includes(subject);
              return (
                <TouchableOpacity
                  key={subject}
                  onPress={() => toggleSubject(subject)}
                  activeOpacity={0.7}
                  className={`border rounded-xl px-4 py-4 mb-3 ${selected ? 'border-indigo-500 bg-indigo-50' : 'border-gray-200 bg-white'}`}
                >
                  <Text className={`text-base ${selected ? 'text-indigo-700 font-semibold' : 'text-gray-700'}`}>
                    {subject}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
          <TouchableOpacity
            onPress={() => setStep(1)}
            activeOpacity={0.85}
            className="bg-indigo-600 rounded-xl py-4 items-center mb-2"
          >
            <Text className="text-white font-semibold text-base">Continuer</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setStep(1)} className="items-center mb-4">
            <Text className="text-gray-400 text-sm">Passer</Text>
          </TouchableOpacity>
        </View>
      )}

      {step === 1 && (
        <View className="flex-1 px-6">
          <Text className="text-2xl font-bold text-gray-900 mb-2">Ton objectif du jour</Text>
          <Text className="text-sm text-gray-500 mb-8">
            Combien de cartes veux-tu réviser chaque jour ?
          </Text>
          <View className="flex-1 justify-center">
            {DAILY_GOAL_OPTIONS.map((goal) => (
              <TouchableOpacity
                key={goal}
                onPress={() => setDailyGoal(goal)}
                activeOpacity={0.7}
                className={`border rounded-xl px-4 py-5 mb-3 items-center ${dailyGoal === goal ? 'border-indigo-500 bg-indigo-50' : 'border-gray-200 bg-white'}`}
              >
                <Text className={`text-xl font-bold ${dailyGoal === goal ? 'text-indigo-700' : 'text-gray-900'}`}>
                  {goal} cartes
                </Text>
                <Text className="text-xs text-gray-500 mt-1">
                  {goal <= 10 ? '~5 min/jour' : goal <= 20 ? '~10 min/jour' : goal <= 30 ? '~15 min/jour' : '~25 min/jour'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <TouchableOpacity
            onPress={() => setStep(2)}
            activeOpacity={0.85}
            className="bg-indigo-600 rounded-xl py-4 items-center mb-4"
          >
            <Text className="text-white font-semibold text-base">Continuer</Text>
          </TouchableOpacity>
        </View>
      )}

      {step === 2 && (
        <View className="flex-1 px-6">
          <Text className="text-2xl font-bold text-gray-900 mb-2">Date de ton examen</Text>
          <Text className="text-sm text-gray-500 mb-8">
            On adaptera ton planning de révision en conséquence.
          </Text>
          <View className="flex-1 justify-center">
            {EXAM_DATES.map((item) => (
              <TouchableOpacity
                key={item.label}
                onPress={() => setExamDate(item.value)}
                activeOpacity={0.7}
                className={`border rounded-xl px-4 py-5 mb-3 items-center ${examDate === item.value ? 'border-indigo-500 bg-indigo-50' : 'border-gray-200 bg-white'}`}
              >
                <Text className={`text-lg font-semibold ${examDate === item.value ? 'text-indigo-700' : 'text-gray-900'}`}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <TouchableOpacity
            onPress={handleFinish}
            disabled={saving}
            activeOpacity={0.85}
            className="bg-indigo-600 rounded-xl py-4 items-center mb-4"
          >
            <Text className="text-white font-semibold text-base">
              {saving ? 'Enregistrement…' : 'Commencer'}
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
}
