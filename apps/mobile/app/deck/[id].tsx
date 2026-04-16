import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { SafeAreaView } from 'react-native-safe-area-context';
import { View, Text, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { getDeckById, getCardsByDeck, deleteCard } from '@mnemo/shared/api';
import { supabase } from '../../lib/supabase';
import type { Card } from '@mnemo/shared/types';

export default function DeckDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const queryClient = useQueryClient();

  const { data: deck, isLoading: deckLoading } = useQuery({
    queryKey: ['deck', id],
    queryFn: () => getDeckById(supabase, id),
    enabled: !!id,
  });

  const { data: cards = [], isLoading: cardsLoading } = useQuery({
    queryKey: ['cards', id],
    queryFn: () => getCardsByDeck(supabase, id),
    enabled: !!id,
  });

  const { mutate: remove } = useMutation({
    mutationFn: (cardId: string) => deleteCard(supabase, cardId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['cards', id] }),
  });

  if (deckLoading) {
    return (
      <SafeAreaView className="flex-1 bg-white items-center justify-center">
        <ActivityIndicator color="#2563eb" />
      </SafeAreaView>
    );
  }

  if (!deck) {
    return (
      <SafeAreaView className="flex-1 bg-white items-center justify-center">
        <Text className="text-gray-500">Deck introuvable</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-white">
      <View className="px-6 pt-6 pb-4">
        <TouchableOpacity onPress={() => router.back()} className="mb-4">
          <Text className="text-blue-600">← Retour</Text>
        </TouchableOpacity>
        <View className="flex-row items-center justify-between">
          <View className="flex-1">
            <Text className="text-2xl font-bold">{deck.name}</Text>
            {deck.subject ? (
              <Text className="text-sm text-gray-500 mt-0.5">{deck.subject}</Text>
            ) : null}
          </View>
          <View className="flex-row gap-2">
            <TouchableOpacity
              onPress={() => router.push(`/review/${id}`)}
              className="bg-indigo-600 px-4 py-2 rounded-xl"
            >
              <Text className="text-white font-semibold">Réviser</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => router.push(`/deck/${id}/card-new`)}
              className="bg-blue-600 px-4 py-2 rounded-xl"
            >
              <Text className="text-white font-semibold">+ Carte</Text>
            </TouchableOpacity>
          </View>
        </View>
        <Text className="text-sm text-gray-400 mt-2">{cards.length} carte{cards.length !== 1 ? 's' : ''}</Text>
      </View>

      {cardsLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#2563eb" />
        </View>
      ) : cards.length === 0 ? (
        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-gray-400 text-base text-center">
            Aucune carte dans ce deck.{'\n'}Ajoute ta première carte !
          </Text>
        </View>
      ) : (
        <FlatList
          data={cards}
          keyExtractor={(item) => item.id}
          contentContainerClassName="px-6 pb-6"
          renderItem={({ item }) => (
            <CardItem card={item} onDelete={() => remove(item.id)} />
          )}
        />
      )}
    </SafeAreaView>
  );
}

function CardItem({ card, onDelete }: { card: Card; onDelete: () => void }) {
  return (
    <View className="bg-gray-50 border border-gray-200 rounded-2xl p-4 mb-3">
      <View className="flex-row justify-between items-start">
        <View className="flex-1 mr-2">
          <Text className="text-sm font-medium text-gray-900 mb-1">{card.front}</Text>
          <Text className="text-sm text-gray-500">{card.back}</Text>
        </View>
        <TouchableOpacity onPress={onDelete}>
          <Text className="text-red-400 text-xs">Suppr.</Text>
        </TouchableOpacity>
      </View>
      {card.ai_generated && !card.ai_verified ? (
        <View className="mt-2 bg-amber-50 rounded-lg px-2 py-1 self-start">
          <Text className="text-amber-600 text-xs">IA — à vérifier</Text>
        </View>
      ) : null}
    </View>
  );
}
