import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createCard } from '@mnemo/shared/api';
import { supabase } from '../../../lib/supabase';

export default function NewCardScreen() {
  const { id: deckId } = useLocalSearchParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');

  const { mutate, isPending, error } = useMutation({
    mutationFn: () =>
      createCard(supabase, {
        deck_id: deckId,
        type: 'basic',
        front: front.trim(),
        back: back.trim(),
        ai_generated: false,
        ai_verified: false,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cards', deckId] });
      router.back();
    },
  });

  return (
    <SafeAreaView className="flex-1 bg-white">
      <View className="flex-row items-center px-6 pt-6 pb-4">
        <TouchableOpacity onPress={() => router.back()} className="mr-4">
          <Text className="text-blue-600">← Retour</Text>
        </TouchableOpacity>
        <Text className="text-xl font-bold">Nouvelle carte</Text>
      </View>

      <ScrollView className="flex-1 px-6">
        <View className="space-y-5 mt-2">
          <View>
            <Text className="text-sm font-medium text-gray-700 mb-1">Recto (question) *</Text>
            <TextInput
              className="border border-gray-300 rounded-xl px-4 py-3 text-base min-h-[80px]"
              placeholder="Question ou terme à retenir"
              value={front}
              onChangeText={setFront}
              multiline
              textAlignVertical="top"
              autoFocus
            />
          </View>

          <View>
            <Text className="text-sm font-medium text-gray-700 mb-1">Verso (réponse) *</Text>
            <TextInput
              className="border border-gray-300 rounded-xl px-4 py-3 text-base min-h-[80px]"
              placeholder="Réponse ou définition"
              value={back}
              onChangeText={setBack}
              multiline
              textAlignVertical="top"
            />
          </View>

          {error ? (
            <View className="bg-red-50 border border-red-200 rounded-xl px-4 py-3">
              <Text className="text-red-600 text-sm">{error.message}</Text>
            </View>
          ) : null}
        </View>
      </ScrollView>

      <View className="px-6 pb-6 pt-2">
        <TouchableOpacity
          className="bg-blue-600 rounded-xl py-4 items-center"
          onPress={() => mutate()}
          disabled={!front.trim() || !back.trim() || isPending}
        >
          {isPending ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text className="text-white font-semibold text-base">Ajouter la carte</Text>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}
