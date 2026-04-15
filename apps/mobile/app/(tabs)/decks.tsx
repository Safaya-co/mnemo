import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text, View, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { getDecks, deleteDeck } from '@mnemo/shared/api';
import { supabase } from '../../lib/supabase';
import { useSession } from '../../hooks/useSession';
import type { Deck } from '@mnemo/shared/types';

export default function DecksScreen() {
  const { session } = useSession();
  const queryClient = useQueryClient();
  const userId = session?.user.id ?? '';

  const { data: decks = [], isLoading } = useQuery({
    queryKey: ['decks', userId],
    queryFn: () => getDecks(supabase, userId),
    enabled: !!userId,
  });

  const { mutate: remove } = useMutation({
    mutationFn: (id: string) => deleteDeck(supabase, id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['decks', userId] }),
  });

  return (
    <SafeAreaView className="flex-1 bg-white">
      <View className="flex-row items-center justify-between px-6 pt-6 pb-4">
        <Text className="text-2xl font-bold">Mes decks</Text>
        <TouchableOpacity
          onPress={() => router.push('/deck/new')}
          className="bg-blue-600 px-4 py-2 rounded-xl"
        >
          <Text className="text-white font-semibold">+ Nouveau</Text>
        </TouchableOpacity>
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#2563eb" />
        </View>
      ) : decks.length === 0 ? (
        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-gray-400 text-base text-center">
            Aucun deck pour l'instant.{'\n'}Crée ton premier deck !
          </Text>
        </View>
      ) : (
        <FlatList
          data={decks}
          keyExtractor={(item) => item.id}
          contentContainerClassName="px-6 pb-6"
          renderItem={({ item }) => <DeckCard deck={item} onDelete={() => remove(item.id)} />}
        />
      )}
    </SafeAreaView>
  );
}

function DeckCard({ deck, onDelete }: { deck: Deck; onDelete: () => void }) {
  return (
    <TouchableOpacity
      onPress={() => router.push(`/deck/${deck.id}`)}
      className="bg-white border border-gray-200 rounded-2xl p-4 mb-3 active:opacity-70"
    >
      <View className="flex-row items-center justify-between">
        <View className="flex-1">
          <Text className="text-base font-semibold text-gray-900">{deck.name}</Text>
          {deck.subject ? (
            <Text className="text-sm text-gray-500 mt-0.5">{deck.subject}</Text>
          ) : null}
        </View>
        <TouchableOpacity onPress={onDelete} className="p-2 ml-2">
          <Text className="text-red-400 text-xs">Suppr.</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
}
