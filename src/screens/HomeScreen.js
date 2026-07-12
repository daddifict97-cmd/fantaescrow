import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import supabase from '../services/supabase';
import { useLega } from '../context/LegaContext';

export default function HomeScreen({ navigation }) {
  const { legaAttiva } = useLega();

  const handleSignOut = () => {
    Alert.alert(
      'Esci',
      'Sei sicuro di voler uscire?',
      [
        { text: 'Annulla', style: 'cancel' },
        { text: 'Esci', onPress: async () => { await supabase.auth.signOut(); } },
      ],
      { cancelable: true }
    );
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.signOutButton} onPress={handleSignOut}>
        <Text style={styles.signOutText}>Esci</Text>
      </TouchableOpacity>
      <Text style={styles.title}>FantaEscrow</Text>
      <Text style={styles.subtitle}>Benvenuto nella tua lega</Text>
      <TouchableOpacity style={styles.primaryButton} onPress={() => navigation.navigate('CreaLega')}>
        <Text style={styles.primaryButtonText}>Crea una Lega</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.secondaryButton} onPress={() => navigation.navigate('UniścitiLega')}>
        <Text style={styles.secondaryButtonText}>Unisciti a una Lega</Text>
      </TouchableOpacity>
      {legaAttiva?.nome ? (
        <Text style={styles.activeLeagueText}>Lega attiva: {legaAttiva.nome}</Text>
      ) : null}
      <TouchableOpacity style={styles.tertiaryButton} onPress={() => navigation.navigate('MiaLega')}>
        <Text style={styles.tertiaryButtonText}>Le mie Leghe</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f5f5f5',
    paddingHorizontal: 24,
    paddingTop: 60,
  },
  signOutButton: {
    position: 'absolute',
    top: 50,
    right: 16,
    backgroundColor: '#d32f2f',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 6,
  },
  signOutText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1a1a2e',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginBottom: 24,
  },
  primaryButton: {
    width: '100%',
    height: 50,
    backgroundColor: '#1a73e8',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  secondaryButton: {
    width: '100%',
    height: 50,
    backgroundColor: '#6c757d',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  tertiaryButton: {
    width: '100%',
    height: 50,
    backgroundColor: '#7c3aed',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
  },
  tertiaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  activeLeagueText: {
    marginTop: 12,
    marginBottom: 4,
    fontSize: 14,
    color: '#4b5563',
    fontWeight: '600',
    textAlign: 'center',
  },
});