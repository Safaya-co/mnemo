import { SafeAreaView } from 'react-native-safe-area-context';
import { Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';

export default function ReviewScreen() {
  const { deckId } = useLocalSearchParams<{ deckId: string }>();

  return (
    <SafeAreaView className="flex-1 bg-white">
      <View className="flex-1 items-center justify-center p-6">
        <Text className="text-base text-gray-500">
          Session de révision (deck: {deckId}) — à implémenter (US-020 à US-026)
        </Text>
      </View>
    </SafeAreaView>
  );
}
