import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Alert, StyleSheet } from 'react-native';
import { supabase } from '../services/supabase';

export default function UniscitiLegaScreen() {
  const [code, setCode] = useState('');

  const handleJoinLeague = async () => {
    const trimmedCode = code.trim();
    if (trimmedCode.length !== 6) {
      Alert.alert('Codice non valido', 'Inserisci un codice di 6 caratteri.');
      return;
    }

    try {
      const { data, error } = await supabase
        .from('leghe')
        .select('id, nome')
        .eq('codice_invito', trimmedCode)
        .single();

      if (error || !data) {
        Alert.alert('Codice non valido');
        return;
      }

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        Alert.alert('Errore', 'Devi essere autenticato per entrare in una lega.');
        return;
      }

      const { error: participantError } = await supabase.from('partecipanti_lega').insert({
        lega_id: data.id,
        utente_id: user.id,
      });

      if (participantError) {
        Alert.alert('Errore', participantError.message);
        return;
      }

      Alert.alert('Benvenuto nella lega', `Benvenuto nella lega: ${data.nome}!`);
    } catch (err) {
      Alert.alert('Errore', err.message || JSON.stringify(err));
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Unisciti a una Lega</Text>
      <TextInput
        style={styles.input}
        placeholder="Codice invito"
        autoCapitalize="characters"
        value={code}
        maxLength={6}
        onChangeText={(text) => setCode(text.toUpperCase())}
      />
      <TouchableOpacity style={styles.button} onPress={handleJoinLeague}>
        <Text style={styles.buttonText}>Entra nella Lega</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    padding: 24,
    justifyContent: 'center',
    paddingTop: 60,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1a1a2e',
    textAlign: 'center',
    marginBottom: 24,
  },
  input: {
    height: 50,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 12,
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    fontSize: 16,
    marginBottom: 16,
  },
  button: {
    height: 50,
    borderRadius: 12,
    backgroundColor: '#28a745',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
