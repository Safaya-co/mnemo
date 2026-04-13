import { SafeAreaView } from 'react-native-safe-area-context';
import { Text, View } from 'react-native';

export default function HomeScreen() {
  return (
    <SafeAreaView className="flex-1 bg-white">
      <View className="flex-1 items-center justify-center p-6">
        <Text className="text-4xl font-bold text-primary mb-2">Mnemo</Text>
        <Text className="text-base text-gray-500 text-center">
          Tableau de bord — à implémenter (US-032)
        </Text>
      </View>
    </SafeAreaView>
  );
}
