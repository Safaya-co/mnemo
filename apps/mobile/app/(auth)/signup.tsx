import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, KeyboardAvoidingView, Platform } from 'react-native';
import { Link } from 'expo-router';
import { supabase } from '../../lib/supabase';
import { signInWithProvider } from '../../lib/oauth';

export default function SignupScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSignup() {
    setLoading(true);
    setError('');

    const { error } = await supabase.auth.signUp({ email, password });

    if (error) setError(error.message);
    setLoading(false);
  }

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-white"
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View className="flex-1 justify-center px-6">
        <Text className="text-3xl font-bold text-center mb-2">Créer un compte</Text>
        <Text className="text-gray-500 text-center mb-10">Commence à réviser intelligemment</Text>

        <View className="space-y-4">
          <View>
            <Text className="text-sm font-medium text-gray-700 mb-1">Email</Text>
            <TextInput
              className="w-full border border-gray-300 rounded-xl px-4 py-3 text-base"
              placeholder="toi@exemple.fr"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              autoComplete="email"
            />
          </View>

          <View>
            <Text className="text-sm font-medium text-gray-700 mb-1">Mot de passe</Text>
            <TextInput
              className="w-full border border-gray-300 rounded-xl px-4 py-3 text-base"
              placeholder="6 caractères minimum"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoComplete="new-password"
            />
          </View>

          {error ? (
            <View className="bg-red-50 border border-red-200 rounded-xl px-4 py-3">
              <Text className="text-red-600 text-sm">{error}</Text>
            </View>
          ) : null}

          <TouchableOpacity
            className="bg-blue-600 rounded-xl py-4 items-center mt-2"
            onPress={handleSignup}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text className="text-white font-semibold text-base">Créer mon compte</Text>
            )}
          </TouchableOpacity>
        </View>

        {/* SSO */}
        <View className="mt-6">
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
            <View style={{ flex: 1, height: 1 }} className="bg-gray-200" />
            <Text className="text-gray-400 text-xs mx-4">ou</Text>
            <View style={{ flex: 1, height: 1 }} className="bg-gray-200" />
          </View>

          <TouchableOpacity
            onPress={() => signInWithProvider('google').catch((e) => setError(e.message))}
            activeOpacity={0.8}
            className="border border-gray-300 rounded-xl py-3.5 items-center mb-3"
          >
            <Text className="text-gray-700 font-medium text-base">Continuer avec Google</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => signInWithProvider('apple').catch((e) => setError(e.message))}
            activeOpacity={0.8}
            className="bg-black rounded-xl py-3.5 items-center"
          >
            <Text className="text-white font-medium text-base">Continuer avec Apple</Text>
          </TouchableOpacity>
        </View>

        <View className="flex-row justify-center mt-8">
          <Text className="text-gray-500">Déjà un compte ? </Text>
          <Link href="/(auth)/login">
            <Text className="text-blue-600 font-medium">Se connecter</Text>
          </Link>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
