import { SafeAreaView } from 'react-native-safe-area-context';
import { Text, View } from 'react-native';

export default function DecksScreen() {
  return (
    <SafeAreaView className="flex-1 bg-white">
      <View className="flex-1 p-6">
        <Text className="text-2xl font-bold mb-4">Mes decks</Text>
        <Text className="text-base text-gray-500">
          Liste des decks — à implémenter (US-010 à US-014)
        </Text>
      </View>
    </SafeAreaView>
  );
}
