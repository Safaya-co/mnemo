import { Tabs } from 'expo-router';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#6366f1',
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Accueil',
          tabBarIcon: () => null,
        }}
      />
      <Tabs.Screen
        name="decks"
        options={{
          title: 'Mes decks',
          tabBarIcon: () => null,
        }}
      />
    </Tabs>
  );
}
