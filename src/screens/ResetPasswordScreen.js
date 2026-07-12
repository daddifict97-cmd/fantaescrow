import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Alert, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../services/supabase';

export default function ResetPasswordScreen({ navigation, route }) {
  const [codice, setCodice] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [mostraPassword, setMostraPassword] = useState(false);
  const [mostraConfermaPassword, setMostraConfermaPassword] = useState(false);

  const handleResetPassword = async () => {
    if (!codice.trim()) {
      Alert.alert('Errore', 'Inserisci il codice ricevuto via email.');
      return;
    }

    if (!newPassword.trim() || !confirmPassword.trim()) {
      Alert.alert('Errore', 'Compila sia la nuova password che la conferma.');
      return;
    }

    if (newPassword !== confirmPassword) {
      Alert.alert('Errore', 'Le password non coincidono.');
      return;
    }

    try {
      const email = route?.params?.email;

      if (!email) {
        Alert.alert('Errore', 'Email mancante, torna alla schermata precedente');
        return;
      }

      const { error: verifyError } = await supabase.auth.verifyOtp({
        email,
        token: codice,
        type: 'recovery',
      });

      if (verifyError) {
        Alert.alert('Errore', 'Link non valido o scaduto.');
        return;
      }

      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (updateError) {
        Alert.alert('Errore', updateError.message || 'Impossibile aggiornare la password.');
        return;
      }

      Alert.alert('Successo', 'Password aggiornata con successo.');
      await supabase.auth.signOut();
    } catch (err) {
      Alert.alert('Errore', err.message || 'Si è verificato un errore durante il reset della password.');
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Reimposta password</Text>
      <Text style={styles.subtitle}>Incolla il link ricevuto via email e scegli una nuova password.</Text>

      <TextInput
        style={styles.input}
        placeholder="Codice ricevuto via email"
        keyboardType="numeric"
        value={codice}
        onChangeText={setCodice}
      />

      <View style={styles.passwordRow}>
        <TextInput
          style={[styles.input, styles.passwordInput]}
          placeholder="Nuova password"
          secureTextEntry={!mostraPassword}
          value={newPassword}
          onChangeText={setNewPassword}
        />
        <TouchableOpacity
          style={styles.eyeButton}
          onPress={() => setMostraPassword((prev) => !prev)}
        >
          <Ionicons name={mostraPassword ? 'eye-off' : 'eye'} size={22} color="#1a73e8" />
        </TouchableOpacity>
      </View>

      <View style={styles.passwordRow}>
        <TextInput
          style={[styles.input, styles.passwordInput]}
          placeholder="Conferma password"
          secureTextEntry={!mostraConfermaPassword}
          value={confirmPassword}
          onChangeText={setConfirmPassword}
        />
        <TouchableOpacity
          style={styles.eyeButton}
          onPress={() => setMostraConfermaPassword((prev) => !prev)}
        >
          <Ionicons name={mostraConfermaPassword ? 'eye-off' : 'eye'} size={22} color="#1a73e8" />
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.button} onPress={handleResetPassword}>
        <Text style={styles.buttonText}>Reimposta password</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
        <Text style={styles.backButtonText}>Torna indietro</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
    backgroundColor: '#f5f5f5',
    paddingTop: 60,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#1a1a2e',
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 16,
    textAlign: 'center',
    color: '#666',
    marginBottom: 24,
  },
  input: {
    height: 50,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 12,
    paddingHorizontal: 16,
    backgroundColor: '#fff',
    marginBottom: 16,
  },
  passwordRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  passwordInput: {
    flex: 1,
    marginBottom: 16,
  },
  eyeButton: {
    marginLeft: 10,
    marginBottom: 16,
    padding: 10,
  },
  button: {
    height: 50,
    borderRadius: 12,
    backgroundColor: '#28a745',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  backButton: {
    marginTop: 20,
    alignItems: 'center',
  },
  backButtonText: {
    color: '#1a73e8',
    fontSize: 15,
  },
});
