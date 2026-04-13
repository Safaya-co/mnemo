import { SafeAreaView } from 'react-native-safe-area-context';
import { Text, View } from 'react-native';

export default function OnboardingScreen() {
  return (
    <SafeAreaView className="flex-1 bg-white">
      <View className="flex-1 items-center justify-center p-6">
        <Text className="text-2xl font-bold mb-4">Bienvenue sur Mnemo</Text>
        <Text className="text-base text-gray-500 text-center">
          Onboarding — à implémenter (US-030, US-031, US-032)
        </Text>
      </View>
    </SafeAreaView>
  );
}
