import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert, ScrollView } from 'react-native';
import { supabase } from '../services/supabase';
import { useLega } from '../context/LegaContext';

export default function CalendarioScreen() {
  const [userId, setUserId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lega, setLega] = useState(null);
  const [partite, setPartite] = useState([]);
  const [modalitaOk, setModalitaOk] = useState(true);
  const { legaAttiva } = useLega();

  const loadCalendario = async () => {
    try {
      setLoading(true);

      if (!legaAttiva?.id) {
        setLega(null);
        setPartite([]);
        setLoading(false);
        return;
      }

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        Alert.alert('Errore', 'Devi essere autenticato per vedere il calendario.');
        setLoading(false);
        return;
      }

      setUserId(user.id);

      const { data: legaData, error: legaError } = await supabase
        .from('leghe')
        .select('id, nome, modalita, admin_id')
        .eq('id', legaAttiva.id)
        .single();

      if (legaError) {
        Alert.alert('Errore', legaError.message || 'Impossibile recuperare i dettagli della lega.');
        setLoading(false);
        return;
      }

      setLega(legaData);
      const isTestaATesta = legaData?.modalita === 'testa_a_testa';
      setModalitaOk(isTestaATesta);

      if (!isTestaATesta) {
        setPartite([]);
        setLoading(false);
        return;
      }

      const { data: partiteData, error: partiteError } = await supabase
        .from('partite')
        .select('giornata, utente_casa, utente_trasferta, utenti_casa:utenti!utente_casa(nome), utenti_trasferta:utenti!utente_trasferta(nome)')
        .eq('lega_id', legaAttiva.id)
        .order('giornata', { ascending: true });

      if (partiteError) {
        Alert.alert('Errore', partiteError.message || 'Impossibile recuperare il calendario.');
        setLoading(false);
        return;
      }

      const partiteFormattate = (partiteData || []).map((partita) => ({
        ...partita,
        nome_casa: partita.utenti_casa?.nome || 'Utente sconosciuto',
        nome_trasferta: partita.utenti_trasferta?.nome || 'Utente sconosciuto',
      }));

      setPartite(partiteFormattate);
    } catch (err) {
      Alert.alert('Errore', err.message || 'Si è verificato un errore durante il caricamento del calendario.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCalendario();
  }, [legaAttiva?.id]);

  const generateCalendar = async () => {
    try {
      if (!lega?.id) {
        Alert.alert('Errore', 'Nessuna lega attiva selezionata.');
        return;
      }

      const { data: partecipantiData, error: partecipantiError } = await supabase
        .from('partecipanti_lega')
        .select('utente_id, utenti(nome)')
        .eq('lega_id', lega.id);

      if (partecipantiError) {
        Alert.alert('Errore', partecipantiError.message || 'Impossibile recuperare i partecipanti della lega.');
        return;
      }

      const partecipanti = (partecipantiData || []).map((item) => ({
        id: item.utente_id,
        nome: item.utenti?.nome || 'Utente sconosciuto',
      }));

      if (partecipanti.length < 2) {
        Alert.alert('Errore', 'Sono necessari almeno due partecipanti per generare il calendario.');
        return;
      }

      const roster = [...partecipanti];
      if (roster.length % 2 !== 0) {
        roster.push(null);
      }

      const giornate = roster.length - 1;
      const partiteGenerate = [];
      let teams = [...roster];

      for (let giornata = 1; giornata <= giornate; giornata += 1) {
        for (let i = 0; i < teams.length / 2; i += 1) {
          const casa = teams[i];
          const trasferta = teams[teams.length - 1 - i];

          if (casa && trasferta) {
            partiteGenerate.push({
              lega_id: lega.id,
              giornata,
              utente_casa: casa.id,
              utente_trasferta: trasferta.id,
              gol_casa: null,
              gol_trasferta: null,
            });
          }
        }

        const [first, ...rest] = teams;
        teams = [first, teams[teams.length - 1], ...rest.slice(0, -1)];
      }

      const { error: insertError } = await supabase.from('partite').insert(partiteGenerate);

      if (insertError) {
        Alert.alert('Errore', insertError.message || 'Impossibile salvare il calendario.');
        return;
      }

      await loadCalendario();
      Alert.alert('Fatto', 'Calendario generato con successo.');
    } catch (err) {
      Alert.alert('Errore', err.message || 'Si è verificato un errore durante la generazione del calendario.');
    }
  };

  const confirmRegenerateCalendar = () => {
    Alert.alert(
      'Rigenerare il calendario?',
      'Tutte le partite esistenti verranno eliminate e ricreate.',
      [
        { text: 'Annulla', style: 'cancel' },
        {
          text: 'Rigenera',
          style: 'destructive',
          onPress: async () => {
            try {
              const { error: deleteError } = await supabase.from('partite').delete().eq('lega_id', lega.id);

              if (deleteError) {
                Alert.alert('Errore', deleteError.message || 'Impossibile cancellare le partite esistenti.');
                return;
              }

              await generateCalendar();
            } catch (err) {
              Alert.alert('Errore', err.message || 'Si è verificato un errore durante la rigenerazione del calendario.');
            }
          },
        },
      ],
    );
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>Caricamento...</Text>
      </View>
    );
  }

  if (!legaAttiva?.id) {
    return (
      <View style={styles.container}>
        <Text style={styles.emptyText}>Seleziona una lega per vedere il calendario.</Text>
      </View>
    );
  }

  if (!modalitaOk) {
    return (
      <View style={styles.container}>
        <Text style={styles.messageText}>Il calendario è disponibile solo per leghe in modalità testa a testa</Text>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.scrollContainer}>
      <View style={styles.container}>
        <Text style={styles.title}>{lega?.nome || 'Calendario'}</Text>

        {partite.length === 0 && userId === lega?.admin_id && (
          <TouchableOpacity style={styles.primaryButton} onPress={generateCalendar}>
            <Text style={styles.primaryButtonText}>Genera calendario</Text>
          </TouchableOpacity>
        )}

        {partite.length > 0 && (
          <>
            {userId === lega?.admin_id && (
              <TouchableOpacity style={styles.secondaryButton} onPress={confirmRegenerateCalendar}>
                <Text style={styles.secondaryButtonText}>Rigenera calendario</Text>
              </TouchableOpacity>
            )}

            {Object.entries(
              partite.reduce((gruppi, partita) => {
                if (!gruppi[partita.giornata]) {
                  gruppi[partita.giornata] = [];
                }
                gruppi[partita.giornata].push(partita);
                return gruppi;
              }, {}),
            ).map(([giornata, partiteGiornata]) => (
              <View key={giornata} style={styles.dayCard}>
                <Text style={styles.dayTitle}>Giornata {giornata}</Text>
                {partiteGiornata.map((partita, index) => (
                  <View key={`${partita.giornata}-${partita.utente_casa}-${partita.utente_trasferta}-${index}`} style={styles.matchCard}>
                    <Text style={styles.matchText}>{partita.nome_casa || 'Utente sconosciuto'} vs {partita.nome_trasferta || 'Utente sconosciuto'}</Text>
                  </View>
                ))}
              </View>
            ))}
          </>
        )}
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
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1a1a2e',
    marginBottom: 16,
    textAlign: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  messageText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginTop: 24,
  },
  primaryButton: {
    backgroundColor: '#16a34a',
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
    marginBottom: 16,
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  secondaryButton: {
    alignSelf: 'flex-start',
    backgroundColor: '#e5e7eb',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 16,
  },
  secondaryButtonText: {
    color: '#1a1a2e',
    fontSize: 14,
    fontWeight: '600',
  },
  dayCard: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  dayTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1a1a2e',
    marginBottom: 8,
  },
  matchCard: {
    backgroundColor: '#f9fafb',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 8,
  },
  matchText: {
    color: '#1a1a2e',
    fontSize: 15,
  },
});
