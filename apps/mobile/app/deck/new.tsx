import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createDeck } from '@mnemo/shared/api';
import { supabase } from '../../lib/supabase';
import { useSession } from '../../hooks/useSession';

export default function NewDeckScreen() {
  const { session } = useSession();
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [subject, setSubject] = useState('');

  const { mutate, isPending, error } = useMutation({
    mutationFn: () =>
      createDeck(supabase, {
        user_id: session!.user.id,
        name: name.trim(),
        subject: subject.trim() || null,
        icon: null,
        color: null,
      }),
    onSuccess: (deck) => {
      queryClient.invalidateQueries({ queryKey: ['decks'] });
      router.replace(`/deck/${deck.id}`);
    },
  });

  return (
    <SafeAreaView className="flex-1 bg-white">
      <View className="flex-row items-center px-6 pt-6 pb-4">
        <TouchableOpacity onPress={() => router.back()} className="mr-4 p-1">
          <Text className="text-blue-600 text-base">← Retour</Text>
        </TouchableOpacity>
        <Text className="text-xl font-bold">Nouveau deck</Text>
      </View>

      <ScrollView className="flex-1 px-6">
        <View className="space-y-5 mt-2">
          <View>
            <Text className="text-sm font-medium text-gray-700 mb-1">Nom du deck *</Text>
            <TextInput
              className="border border-gray-300 rounded-xl px-4 py-3 text-base"
              placeholder="Ex: Anatomie — Membres inférieurs"
              value={name}
              onChangeText={setName}
              autoFocus
            />
          </View>

          <View>
            <Text className="text-sm font-medium text-gray-700 mb-1">Matière</Text>
            <TextInput
              className="border border-gray-300 rounded-xl px-4 py-3 text-base"
              placeholder="Ex: Anatomie, Biochimie…"
              value={subject}
              onChangeText={setSubject}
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
          className="bg-blue-600 rounded-xl py-4 items-center disabled:opacity-50"
          onPress={() => mutate()}
          disabled={!name.trim() || isPending}
        >
          {isPending ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text className="text-white font-semibold text-base">Créer le deck</Text>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}
