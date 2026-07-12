import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../services/supabase';
import { useLega } from '../context/LegaContext';

export default function MiaLegaScreen({ navigation }) {
  const [leghe, setLeghe] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState(null);
  const { setLegaAttiva } = useLega();

  useEffect(() => {
    const loadLeghe = async () => {
      try {
        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser();

        if (userError || !user) {
          Alert.alert('Errore', 'Devi essere autenticato per vedere le tue leghe.');
          setLoading(false);
          return;
        }

        const { data: partecipazioni, error: partecipazioniError } = await supabase
          .from('partecipanti_lega')
          .select('lega_id')
          .eq('utente_id', user.id);

        if (partecipazioniError) {
          Alert.alert('Errore', partecipazioniError.message || 'Impossibile recuperare le leghe partecipate.');
          setLoading(false);
          return;
        }

        if (!partecipazioni || partecipazioni.length === 0) {
          setLeghe([]);
          setLoading(false);
          return;
        }

        const legaIds = partecipazioni.map((item) => item.lega_id);

        const { data: legheData, error: legheError } = await supabase
          .from('leghe')
          .select('id, nome, quota_iscrizione, codice_invito, admin_id')
          .in('id', legaIds);

        if (legheError) {
          Alert.alert('Errore', legheError.message || 'Impossibile recuperare i dettagli delle leghe.');
          setLoading(false);
          return;
        }

        setLeghe(legheData || []);
        setUserId(user.id);
      } catch (err) {
        Alert.alert('Errore', err.message || 'Si è verificato un errore durante il caricamento delle leghe.');
      } finally {
        setLoading(false);
      }
    };

    loadLeghe();
  }, []);

  const handleDeleteLega = async (legaId) => {
    try {
      const { error: partecipantiError } = await supabase
        .from('partecipanti_lega')
        .delete()
        .eq('lega_id', legaId);

      if (partecipantiError) {
        Alert.alert('Errore', partecipantiError.message || 'Impossibile eliminare i partecipanti della lega.');
        return;
      }

      const { error: classificaError } = await supabase
        .from('classifica')
        .delete()
        .eq('lega_id', legaId);

      if (classificaError) {
        Alert.alert('Errore', classificaError.message || 'Impossibile eliminare la classifica della lega.');
        return;
      }

      const { error: confermeError } = await supabase
        .from('giornata_conferme')
        .delete()
        .eq('lega_id', legaId);

      if (confermeError) {
        Alert.alert('Errore', confermeError.message || 'Impossibile eliminare le conferme della lega.');
        return;
      }

      const { error: legaError } = await supabase
        .from('leghe')
        .delete()
        .eq('id', legaId);

      if (legaError) {
        Alert.alert('Errore', legaError.message || 'Impossibile eliminare la lega.');
        return;
      }

      setLeghe((currentLeghe) => currentLeghe.filter((item) => item.id !== legaId));
      Alert.alert('Fatto', 'Lega eliminata con successo.');
    } catch (err) {
      Alert.alert('Errore', err.message || 'Si è verificato un errore durante l eliminazione della lega.');
    }
  };

  const confirmDeleteLega = (lega) => {
    Alert.alert(
      'Eliminare questa lega?',
      'Questa operazione rimuoverà definitivamente la lega e tutti i dati associati.',
      [
        { text: 'Annulla', style: 'cancel' },
        {
          text: 'Elimina',
          style: 'destructive',
          onPress: () => handleDeleteLega(lega.id),
        },
      ],
    );
  };

  const handleCreateLeague = () => {
    if (navigation?.navigate) {
      navigation.navigate('CreaLega');
      return;
    }

    Alert.alert('Crea una lega', 'Vai alla schermata per creare una nuova lega.');
  };

  const handleSelectLega = (lega) => {
    setLegaAttiva({ id: lega.id, nome: lega.nome });

    if (navigation?.navigate) {
      navigation.navigate('Main', { screen: 'Home' });
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>Caricamento...</Text>
      </View>
    );
  }

  if (leghe.length === 0) {
    return (
      <View style={styles.container}>
        <Text style={styles.emptyTitle}>Non hai ancora nessuna lega</Text>
        <TouchableOpacity style={styles.button} onPress={handleCreateLeague}>
          <Text style={styles.buttonText}>Crea una lega</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.scrollContainer}>
      <View style={styles.container}>
        <Text style={styles.title}>Le mie Leghe</Text>

        {leghe.map((lega, index) => (
          <TouchableOpacity
            key={lega.id || `${lega.nome}-${index}`}
            style={styles.card}
            onPress={() => handleSelectLega(lega)}
            activeOpacity={0.8}
          >
            {userId === lega.admin_id && (
              <TouchableOpacity
                style={styles.deleteButton}
                onPress={(event) => {
                  event.stopPropagation?.();
                  confirmDeleteLega(lega);
                }}
              >
                <Ionicons name="trash-outline" size={22} color="#d32f2f" />
              </TouchableOpacity>
            )}
            <Text style={styles.cardTitle}>{lega.nome}</Text>
            <Text style={styles.label}>Quota iscrizione</Text>
            <Text style={styles.value}>€{lega.quota_iscrizione}</Text>
            <Text style={styles.label}>Codice invito</Text>
            <Text style={styles.value}>{lega.codice_invito}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContainer: {
    flexGrow: 1,
  },
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    padding: 24,
    paddingTop: 60,
  },
  loadingText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  emptyTitle: {
    fontSize: 22,
    color: '#1a1a2e',
    textAlign: 'center',
    marginBottom: 20,
    fontWeight: '700',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1a1a2e',
    marginBottom: 20,
    textAlign: 'center',
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 18,
    marginBottom: 14,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 8,
    elevation: 2,
  },
  cardTitle: {
    fontSize: 18,
    color: '#1a1a2e',
    fontWeight: '700',
    marginBottom: 10,
  },
  label: {
    color: '#777',
    fontSize: 14,
    marginBottom: 6,
  },
  value: {
    fontSize: 16,
    color: '#1a1a2e',
    fontWeight: '600',
    marginBottom: 8,
  },
  deleteButton: {
    position: 'absolute',
    top: 12,
    right: 12,
    padding: 6,
    zIndex: 1,
  },
  button: {
    marginTop: 16,
    backgroundColor: '#28a745',
    borderRadius: 12,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
});
