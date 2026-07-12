import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ScrollView } from 'react-native';
import { supabase } from '../services/supabase';
import { useLega } from '../context/LegaContext';

export default function InserisciRisultatiScreen({ navigation }) {
  const { legaAttiva } = useLega();
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [participants, setParticipants] = useState([]);
  const [partite, setPartite] = useState([]);
  const [giornata, setGiornata] = useState('1');
  const [modalita, setModalita] = useState(null);
  const [fasciaBaseline, setFasciaBaseline] = useState(null);
  const [fasciaPuntiPerGol, setFasciaPuntiPerGol] = useState(null);
  const [giornataConfermataCompletamente, setGiornataConfermataCompletamente] = useState(false);
  const [totalPartecipanti, setTotalPartecipanti] = useState(0);

  useEffect(() => {
    const loadData = async () => {
      if (!legaAttiva?.id) {
        Alert.alert('Errore', 'Nessuna lega attiva selezionata.');
        setLoading(false);
        return;
      }

      try {
        const { data: userData, error: userError } = await supabase.auth.getUser();

        if (userError || !userData?.user) {
          Alert.alert('Errore', userError?.message || 'Devi essere autenticato per inserire i risultati.');
          setLoading(false);
          return;
        }

        const user = userData.user;
        const { data: legaData, error: legaError } = await supabase
          .from('leghe')
          .select('admin_id, modalita, fascia_baseline, fascia_punti_per_gol')
          .eq('id', legaAttiva.id)
          .single();

        if (legaError || !legaData) {
          Alert.alert('Errore', legaError?.message || 'Impossibile verificare i permessi della lega.');
          setLoading(false);
          return;
        }

        setModalita(legaData.modalita);
        setFasciaBaseline(legaData.fascia_baseline ?? null);
        setFasciaPuntiPerGol(legaData.fascia_punti_per_gol ?? null);

        if (legaData.admin_id !== user.id) {
          setIsAdmin(false);
          setLoading(false);
          return;
        }

        setIsAdmin(true);

        if (legaData.modalita === 'punti') {
          const { data: partecipanti, error: partecipantiError } = await supabase
            .from('partecipanti_lega')
            .select('utente_id, utenti(nome)')
            .eq('lega_id', legaAttiva.id);

          if (partecipantiError) {
            Alert.alert('Errore', partecipantiError.message || 'Impossibile recuperare i partecipanti.');
            setLoading(false);
            return;
          }

          const loadedParticipants = (partecipanti || []).map((item, index) => ({
            id: item.utente_id || `${index}`,
            utente_id: item.utente_id,
            nome: item.utenti?.nome || 'Nome sconosciuto',
            punti: '',
          }));

          setParticipants(loadedParticipants);
          setPartite([]);
        } else if (legaData.modalita === 'testa_a_testa') {
          // Per testa_a_testa, carica il numero totale di partecipanti
          const { count: numPartecipanti, error: countError } = await supabase
            .from('partecipanti_lega')
            .select('*', { count: 'exact', head: true })
            .eq('lega_id', legaAttiva.id);

          if (!countError) {
            setTotalPartecipanti(numPartecipanti || 0);
          }
        }
      } catch (err) {
        Alert.alert('Errore', err.message || 'Si è verificato un errore durante il caricamento.');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [legaAttiva]);

  useEffect(() => {
    const loadPartite = async () => {
      if (!legaAttiva?.id || modalita !== 'testa_a_testa') {
        setPartite([]);
        setGiornataConfermataCompletamente(false);
        return;
      }

      const giornataValue = Number(giornata);
      if (!giornataValue) {
        setPartite([]);
        setGiornataConfermataCompletamente(false);
        return;
      }

      try {
        // Controlla se la giornata è confermata da TUTTI i partecipanti
        const { data: confermeData, error: confermeError } = await supabase
          .from('giornata_conferme')
          .select('utente_id')
          .eq('lega_id', legaAttiva.id)
          .eq('giornata', giornataValue);

        if (!confermeError && confermeData) {
          const numConferme = new Set(confermeData.map(c => c.utente_id)).size;
          setGiornataConfermataCompletamente(numConferme >= totalPartecipanti && totalPartecipanti > 0);
        }

        const { data: partiteData, error: partiteError } = await supabase
          .from('partite')
          .select('id, giornata, utente_casa, utente_trasferta, gol_casa, gol_trasferta, utenti_casa:utenti!utente_casa(nome), utenti_trasferta:utenti!utente_trasferta(nome)')
          .eq('lega_id', legaAttiva.id)
          .eq('giornata', giornataValue);

        if (partiteError) {
          Alert.alert('Errore', partiteError.message || 'Impossibile recuperare le partite della giornata.');
          setPartite([]);
          return;
        }

        const loadedPartite = (partiteData || []).map((item) => ({
          ...item,
          nome_casa: item.utenti_casa?.nome || 'Utente sconosciuto',
          nome_trasferta: item.utenti_trasferta?.nome || 'Utente sconosciuto',
          punteggio_casa: item.punteggio_casa?.toString() || '',
          punteggio_trasferta: item.punteggio_trasferta?.toString() || '',
        }));

        setPartite(loadedPartite);
      } catch (err) {
        Alert.alert('Errore', err.message || 'Si è verificato un errore durante il caricamento delle partite.');
      }
    };

    loadPartite();
  }, [legaAttiva, modalita, giornata, totalPartecipanti]);

  const handlePuntiChange = (utenteId, value) => {
    const cleaned = value.replace(/[^0-9]/g, '');
    setParticipants((prev) =>
      prev.map((item) =>
        item.utente_id === utenteId ? { ...item, punti: cleaned } : item
      )
    );
  };

  const handleMatchScoreChange = (partitaId, field, value) => {
    const cleaned = value.replace(/[^0-9]/g, '');
    setPartite((prev) =>
      prev.map((item) =>
        item.id === partitaId ? { ...item, [field]: cleaned } : item
      )
    );
  };

  const handleGiornataChange = (value) => {
    const cleaned = value.replace(/[^0-9]/g, '');
    setGiornata(cleaned === '' ? '' : cleaned);
  };

  const clearConferme = async (giornataValue) => {
    const { error: deleteError } = await supabase
      .from('giornata_conferme')
      .delete()
      .eq('lega_id', legaAttiva.id)
      .eq('giornata', giornataValue);

    if (deleteError) {
      Alert.alert('Errore', deleteError.message || 'Impossibile azzerare le conferme di giornata.');
      return false;
    }

    return true;
  };

  const handleSaveResults = async () => {
    const giornataValue = Number(giornata) || 1;

    if (modalita === 'punti') {
      const records = participants
        .filter((item) => item.punti !== '')
        .map((item) => ({
          lega_id: legaAttiva.id,
          utente_id: item.utente_id,
          giornata: giornataValue,
          punti: Number(item.punti),
        }));

      if (records.length === 0) {
        Alert.alert('Attenzione', 'Inserisci almeno un punteggio prima di salvare.');
        return;
      }

      try {
        const { error } = await supabase
          .from('classifica')
          .upsert(records, { onConflict: 'lega_id,utente_id,giornata' });

        if (error) {
          Alert.alert('Errore', error.message || 'Impossibile salvare i risultati.');
          return;
        }

        const cleared = await clearConferme(giornataValue);
        if (!cleared) {
          return;
        }

        Alert.alert('Successo', 'Risultati salvati. In attesa di conferma dai partecipanti.');
        setParticipants((prev) => prev.map((item) => ({ ...item, punti: '' })));
        setGiornata('1');
      } catch (err) {
        Alert.alert('Errore', err.message || 'Errore durante il salvataggio dei risultati.');
      }
      return;
    }

    const partiteDaSalvare = partite.filter(
      (item) => item.punteggio_casa !== '' && item.punteggio_trasferta !== ''
    );

    if (partiteDaSalvare.length === 0) {
      Alert.alert('Attenzione', 'Inserisci almeno una partita completata prima di salvare.');
      return;
    }

    try {
      for (const match of partiteDaSalvare) {
        const punteggioCasa = Number(match.punteggio_casa);
        const punteggioTrasferta = Number(match.punteggio_trasferta);
        const golCasa = punteggioCasa >= (fasciaBaseline ?? 0)
          ? Math.max(0, Math.floor((punteggioCasa - fasciaBaseline) / fasciaPuntiPerGol) + 1)
          : 0;
        const golTrasferta = punteggioTrasferta >= (fasciaBaseline ?? 0)
          ? Math.max(0, Math.floor((punteggioTrasferta - fasciaBaseline) / fasciaPuntiPerGol) + 1)
          : 0;

        const { error } = await supabase
          .from('partite')
          .update({
            punteggio_casa: punteggioCasa,
            punteggio_trasferta: punteggioTrasferta,
            gol_casa: golCasa,
            gol_trasferta: golTrasferta,
          })
          .eq('id', match.id);

        if (error) {
          Alert.alert('Errore', error.message || 'Impossibile salvare i risultati della partita.');
          return;
        }
      }

      const cleared = await clearConferme(giornataValue);
      if (!cleared) {
        return;
      }

      Alert.alert('Successo', 'Risultati salvati. In attesa di conferma dai partecipanti.');
      setPartite((prev) => prev.map((item) => ({ ...item, punteggio_casa: '', punteggio_trasferta: '' })));
      setGiornata('1');
    } catch (err) {
      Alert.alert('Errore', err.message || 'Errore durante il salvataggio dei risultati.');
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <Text style={styles.messageText}>Caricamento...</Text>
      </View>
    );
  }

  if (!isAdmin) {
    return (
      <View style={styles.container}>
        <TouchableOpacity
          style={styles.headerButton}
          onPress={() => navigation.navigate('InserisciRisultati')}
        >
          <Text style={styles.headerButtonText}>Inserisci risultati giornata</Text>
        </TouchableOpacity>
        <Text style={styles.messageText}>Solo l'admin della lega può inserire i risultati</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.headerButton}
        onPress={() => navigation.navigate('InserisciRisultati')}
      >
        <Text style={styles.headerButtonText}>Inserisci risultati giornata</Text>
      </TouchableOpacity>
      <Text style={styles.title}>Inserisci risultati</Text>

      <View style={styles.giornataRow}>
        <Text style={styles.label}>Giornata</Text>
        <TextInput
          style={styles.giornataInput}
          keyboardType="numeric"
          value={giornata}
          onChangeText={handleGiornataChange}
          placeholder="1"
          placeholderTextColor="#999"
        />
      </View>

      {modalita === 'testa_a_testa' ? (
        <>
          {giornataConfermataCompletamente ? (
            <View style={styles.lockedMessageContainer}>
              <Text style={styles.lockedMessageTitle}>Giornata confermata da tutti i partecipanti</Text>
              <Text style={styles.lockedMessageText}>Risultati bloccati.</Text>
            </View>
          ) : null}
          <ScrollView style={styles.scrollArea} contentContainerStyle={styles.scrollContent}>
            {partite.length === 0 ? (
              <Text style={styles.messageText}>Nessuna partita trovata per questa giornata.</Text>
            ) : (
              partite.map((item) => (
                <View key={item.id} style={styles.matchCard}>
                  <View style={styles.matchRow}>
                    <View style={styles.teamGroup}>
                      <Text style={styles.teamName}>{item.nome_casa}</Text>
                      {giornataConfermataCompletamente ? (
                        <Text style={styles.scoreLocked}>{item.gol_casa}</Text>
                      ) : (
                        <TextInput
                          style={styles.scoreInput}
                          keyboardType="numeric"
                          value={item.punteggio_casa}
                          onChangeText={(value) => handleMatchScoreChange(item.id, 'punteggio_casa', value)}
                          placeholder="0"
                          placeholderTextColor="#999"
                        />
                      )}
                    </View>
                    <Text style={styles.vsText}>vs</Text>
                    <View style={styles.teamGroup}>
                      <Text style={styles.teamName}>{item.nome_trasferta}</Text>
                      {giornataConfermataCompletamente ? (
                        <Text style={styles.scoreLocked}>{item.gol_trasferta}</Text>
                      ) : (
                        <TextInput
                          style={styles.scoreInput}
                          keyboardType="numeric"
                          value={item.punteggio_trasferta}
                          onChangeText={(value) => handleMatchScoreChange(item.id, 'punteggio_trasferta', value)}
                          placeholder="0"
                          placeholderTextColor="#999"
                        />
                      )}
                    </View>
                  </View>
                </View>
              ))
            )}
          </ScrollView>
        </>
      ) : (
        <ScrollView style={styles.scrollArea} contentContainerStyle={styles.scrollContent}>
          {participants.length === 0 ? (
            <Text style={styles.messageText}>Nessun partecipante trovato.</Text>
          ) : (
            participants.map((item) => (
              <View key={item.id} style={styles.participantRow}>
                <Text style={styles.participantName}>{item.nome}</Text>
                <TextInput
                  style={styles.scoreInput}
                  keyboardType="numeric"
                  value={item.punti}
                  onChangeText={(value) => handlePuntiChange(item.utente_id, value)}
                  placeholder="0"
                  placeholderTextColor="#999"
                />
              </View>
            ))
          )}
        </ScrollView>
      )}

      {!giornataConfermataCompletamente && (
        <TouchableOpacity style={styles.saveButton} onPress={handleSaveResults}>
          <Text style={styles.saveButtonText}>Salva risultati</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    padding: 24,
    paddingTop: 60,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1a1a2e',
    marginBottom: 20,
  },
  messageText: {
    fontSize: 16,
    color: '#444',
    textAlign: 'center',
    marginTop: 24,
  },
  giornataRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#fff',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 16,
  },
  label: {
    fontSize: 16,
    color: '#333',
    fontWeight: '600',
  },
  giornataInput: {
    minWidth: 80,
    textAlign: 'center',
    color: '#1a1a2e',
    fontSize: 16,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: '#f0f0f0',
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 16,
  },
  participantRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#fff',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 12,
  },
  participantName: {
    flex: 1,
    color: '#1a1a2e',
    fontSize: 16,
    marginRight: 16,
  },
  matchCard: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
  },
  matchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  teamGroup: {
    flex: 1,
    alignItems: 'center',
  },
  teamName: {
    color: '#1a1a2e',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
    textAlign: 'center',
  },
  vsText: {
    color: '#666',
    fontSize: 16,
    fontWeight: '700',
    marginHorizontal: 8,
  },
  scoreInput: {
    width: 80,
    textAlign: 'center',
    color: '#1a1a2e',
    fontSize: 16,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: '#f0f0f0',
  },
  saveButton: {
    marginTop: 20,
    height: 52,
    borderRadius: 14,
    backgroundColor: '#28a745',
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  headerButton: {
    backgroundColor: '#1a73e8',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  headerButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  lockedMessageContainer: {
    backgroundColor: '#fff3cd',
    borderRadius: 14,
    padding: 14,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#ffc107',
  },
  lockedMessageTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#856404',
    marginBottom: 4,
  },
  lockedMessageText: {
    fontSize: 14,
    color: '#856404',
  },
  scoreLocked: {
    width: 80,
    textAlign: 'center',
    color: '#1a1a2e',
    fontSize: 18,
    fontWeight: '700',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: '#e8e8e8',
  },
});
