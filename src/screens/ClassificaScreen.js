import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, Alert, TouchableOpacity } from 'react-native';
import { supabase } from '../services/supabase';
import { useLega } from '../context/LegaContext';

const initialPartecipanti = [];

const getPositionStyle = (index) => {
  if (index === 0) return styles.firstPlace;
  if (index === 1) return styles.secondPlace;
  if (index === 2) return styles.thirdPlace;
  return styles.defaultPlace;
};

const getPositionLabel = (index) => `${index + 1}°`;

export default function ClassificaScreen({ navigation }) {
  const [legaNome, setLegaNome] = useState('Classifica');
  const [partecipanti, setPartecipanti] = useState(initialPartecipanti);
  const [modalita, setModalita] = useState(null);
  const { legaAttiva } = useLega();

  useEffect(() => {
    const loadLega = async () => {
      if (!legaAttiva) {
        setLegaNome('Classifica');
        setPartecipanti(initialPartecipanti);
        return;
      }

      try {
        const { data: legaData, error: legaError } = await supabase
          .from('leghe')
          .select('nome, modalita')
          .eq('id', legaAttiva.id)
          .single();

        if (legaError) {
          Alert.alert('Errore', legaError.message || 'Impossibile recuperare i dettagli della lega.');
          return;
        }

        setLegaNome(legaData?.nome || 'Classifica');
        setModalita(legaData?.modalita || null);

        const { data, error } = await supabase
          .from('classifica')
          .select('utente_id, punti, utenti(nome)')
          .eq('lega_id', legaAttiva.id);

        if (error) {
          Alert.alert('Errore', error.message || 'Impossibile recuperare la classifica.');
          return;
        }

        const puntiPerUtente = {};

        data.forEach((riga) => {
          const id = riga.utente_id;
          const nome = riga.utenti?.nome || 'Utente sconosciuto';
          const punti = Number(riga.punti || 0);

          if (!puntiPerUtente[id]) {
            puntiPerUtente[id] = { id, nome, punteggio: 0 };
          }

          puntiPerUtente[id].punteggio += punti;
        });

        const classificaAggregata = Object.values(puntiPerUtente).sort((a, b) => b.punteggio - a.punteggio);
        setPartecipanti(classificaAggregata);
      } catch (err) {
        Alert.alert('Errore', err.message || 'Si è verificato un errore durante il caricamento della lega.');
      }
    };

    loadLega();
  }, [legaAttiva]);

  if (!legaAttiva) {
    return (
      <View style={styles.container}>
        <Text style={styles.emptyText}>Seleziona prima una lega dalla schermata Le mie leghe</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{legaNome}</Text>
      <Text style={styles.subtitle}>Aggiornata ogni giornata</Text>

      <TouchableOpacity
        style={styles.calendarButton}
        onPress={() => navigation.navigate('Calendario')}
      >
        <Text style={styles.calendarButtonText}>Calendario</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.resultsButton}
        onPress={() => navigation.navigate('InserisciRisultati')}
      >
        <Text style={styles.resultsButtonText}>Inserisci risultati giornata</Text>
      </TouchableOpacity>

      {modalita === 'testa_a_testa' && (
        <TouchableOpacity
          style={styles.confirmButton}
          onPress={() => navigation.navigate('ConfermaRisultati')}
        >
          <Text style={styles.confirmButtonText}>Conferma risultati</Text>
        </TouchableOpacity>
      )}

      <FlatList
        data={partecipanti}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item, index }) => (
          <View style={[styles.row, getPositionStyle(index)]}>
            <Text style={styles.position}>{getPositionLabel(index)}</Text>
            <Text style={styles.name}>{item.nome}</Text>
            <Text style={styles.score}>{item.punteggio}</Text>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    paddingHorizontal: 20,
    paddingTop: 60,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1a1a2e',
    marginBottom: 6,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginBottom: 18,
    textAlign: 'center',
  },
  calendarButton: {
    backgroundColor: '#16a34a',
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  calendarButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  resultsButton: {
    backgroundColor: '#2563eb',
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  resultsButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  confirmButton: {
    backgroundColor: '#7c3aed',
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  confirmButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  list: {
    paddingBottom: 20,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 12,
    marginBottom: 10,
  },
  firstPlace: {
    backgroundColor: '#fff3b0',
  },
  secondPlace: {
    backgroundColor: '#e5e7eb',
  },
  thirdPlace: {
    backgroundColor: '#f5d7b3',
  },
  defaultPlace: {
    backgroundColor: '#ffffff',
  },
  position: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1a1a2e',
    width: 48,
  },
  name: {
    flex: 1,
    fontSize: 16,
    color: '#1a1a2e',
    fontWeight: '600',
    marginLeft: 8,
  },
  score: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1a1a2e',
  },
});