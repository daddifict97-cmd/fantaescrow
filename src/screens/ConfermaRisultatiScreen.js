import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert, FlatList } from 'react-native';
import { supabase } from '../services/supabase';
import { useLega } from '../context/LegaContext';

export default function ConfermaRisultatiScreen() {
  const { legaAttiva } = useLega();
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState(null);
  const [giornate, setGiornate] = useState([]);

  useEffect(() => {
    const loadConferme = async () => {
      if (!legaAttiva?.id) {
        Alert.alert('Errore', 'Seleziona prima una lega.');
        setLoading(false);
        return;
      }

      try {
        const { data: userData, error: userError } = await supabase.auth.getUser();
        if (userError || !userData?.user) {
          Alert.alert('Errore', userError?.message || 'Devi essere autenticato per vedere le conferme.');
          setLoading(false);
          return;
        }

        const currentUserId = userData.user.id;
        setUserId(currentUserId);

        // Recupera la modalità dalla lega attiva
        const { data: legaData, error: legaError } = await supabase
          .from('leghe')
          .select('modalita')
          .eq('id', legaAttiva.id)
          .single();

        if (legaError) {
          Alert.alert('Errore', legaError.message || 'Impossibile recuperare la modalità della lega.');
          setLoading(false);
          return;
        }

        const modalita = legaData?.modalita;

        if (modalita === 'testa_a_testa') {
          // Logica per testa a testa: interroga partite
          const { data: partite, error: partiteError } = await supabase
            .from('partite')
            .select(`
              giornata,
              gol_casa,
              gol_trasferta,
              utente_casa,
              utente_trasferta,
              utente_casa_info:utenti!partite_utente_casa_fkey(nome),
              utente_trasferta_info:utenti!partite_utente_trasferta_fkey(nome)
            `)
            .eq('lega_id', legaAttiva.id)
            .not('gol_casa', 'is', null)
            .not('gol_trasferta', 'is', null)
            .order('giornata', { ascending: true });

          if (partiteError) {
            Alert.alert('Errore', partiteError.message || 'Impossibile recuperare le partite.');
            setLoading(false);
            return;
          }

          if (!partite || partite.length === 0) {
            setGiornate([]);
            setLoading(false);
            return;
          }

          // Ottieni giornate distinte
          const giornataSet = [...new Set(partite.map((item) => item.giornata))];

          // Recupera le conferme di questo utente
          const { data: conferme, error: confermeError } = await supabase
            .from('giornata_conferme')
            .select('giornata')
            .eq('lega_id', legaAttiva.id)
            .eq('utente_id', currentUserId);

          if (confermeError) {
            Alert.alert('Errore', confermeError.message || 'Impossibile verificare le conferme.');
            setLoading(false);
            return;
          }

          const confermate = new Set((conferme || []).map((item) => item.giornata));
          const grouped = giornataSet.map((giornataValue) => ({
            giornata: giornataValue,
            confermato: confermate.has(giornataValue),
            partite: partite
              .filter((item) => item.giornata === giornataValue)
              .map((item) => ({
                nomeCasa: item.utente_casa_info?.nome || 'Casa',
                nomeTrasferta: item.utente_trasferta_info?.nome || 'Trasferta',
                golCasa: item.gol_casa,
                golTrasferta: item.gol_trasferta,
              })),
          }));

          setGiornate(grouped);
        } else if (modalita === 'punti') {
          // Logica originale per punti
          const { data: risultati, error: risultatiError } = await supabase
            .from('classifica')
            .select('giornata, punti, utente_id, utenti(nome)')
            .eq('lega_id', legaAttiva.id)
            .order('giornata', { ascending: true });

          if (risultatiError) {
            Alert.alert('Errore', risultatiError.message || 'Impossibile recuperare i risultati.');
            setLoading(false);
            return;
          }

          if (!risultati || risultati.length === 0) {
            setGiornate([]);
            setLoading(false);
            return;
          }

          const giornataSet = [...new Set(risultati.map((item) => item.giornata))];
          const { data: conferme, error: confermeError } = await supabase
            .from('giornata_conferme')
            .select('giornata')
            .eq('lega_id', legaAttiva.id)
            .eq('utente_id', currentUserId);

          if (confermeError) {
            Alert.alert('Errore', confermeError.message || 'Impossibile verificare le conferme.');
            setLoading(false);
            return;
          }

          const confermate = new Set((conferme || []).map((item) => item.giornata));
          const grouped = giornataSet.map((giornataValue) => ({
            giornata: giornataValue,
            confermato: confermate.has(giornataValue),
            risultati: risultati
              .filter((item) => item.giornata === giornataValue)
              .map((item) => ({
                utente_id: item.utente_id,
                nome: item.utenti?.nome || 'Partecipante',
                punti: item.punti,
              })),
          }));

          setGiornate(grouped);
        } else {
          Alert.alert('Errore', 'Modalità lega non riconosciuta.');
          setLoading(false);
          return;
        }
      } catch (err) {
        Alert.alert('Errore', err.message || 'Si è verificato un errore durante il caricamento.');
      } finally {
        setLoading(false);
      }
    };

    loadConferme();
  }, [legaAttiva]);

  const handleConfirm = async (giornataValue) => {
    if (!userId || !legaAttiva?.id) {
      Alert.alert('Errore', 'Informazioni utente non disponibili.');
      return;
    }

    try {
      const { error } = await supabase
        .from('giornata_conferme')
        .insert([{ lega_id: legaAttiva.id, giornata: giornataValue, utente_id: userId }]);

      if (error) {
        Alert.alert('Errore', error.message || 'Impossibile confermare la giornata.');
        return;
      }

      Alert.alert('Successo', 'Risultati confermati con successo.');
      setGiornate((prev) =>
        prev.map((item) =>
          item.giornata === giornataValue ? { ...item, confermato: true } : item
        )
      );
    } catch (err) {
      Alert.alert('Errore', err.message || 'Si è verificato un errore durante la conferma.');
    }
  };

  const renderRisultati = (risultati) => (
    <View style={styles.resultsContainer}>
      {risultati.map((result) => (
        <View key={`${result.utente_id}-${result.punti}`} style={styles.resultRow}>
          <Text style={styles.resultName}>{result.nome}</Text>
          <Text style={styles.resultPoints}>{result.punti}</Text>
        </View>
      ))}
    </View>
  );

  const renderPartite = (partite) => (
    <View style={styles.partiteContainer}>
      {partite.map((partita, index) => (
        <View key={index} style={styles.partitaRow}>
          <Text style={styles.partitaText}>
            {partita.nomeCasa} {partita.golCasa} - {partita.golTrasferta} {partita.nomeTrasferta}
          </Text>
        </View>
      ))}
    </View>
  );

  const renderItem = ({ item }) => (
    <View style={styles.giornataCard}>
      <View style={styles.giornataHeader}>
        <Text style={styles.giornataTitle}>Giornata {item.giornata}</Text>
        {item.confermato ? (
          <Text style={styles.confirmedText}>Confermato ✓</Text>
        ) : null}
      </View>

      {item.partite ? renderPartite(item.partite) : renderRisultati(item.risultati)}

      {!item.confermato ? (
        <TouchableOpacity style={styles.confirmButton} onPress={() => handleConfirm(item.giornata)}>
          <Text style={styles.confirmButtonText}>Conferma questi risultati</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );

  if (loading) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>Caricamento...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Conferma risultati</Text>
      <FlatList
        data={giornate}
        keyExtractor={(item) => item.giornata.toString()}
        renderItem={renderItem}
        ListEmptyComponent={<Text style={styles.emptyText}>Nessuna giornata disponibile.</Text>}
        contentContainerStyle={giornate.length === 0 ? styles.emptyContainer : null}
      />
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
    marginBottom: 16,
  },
  loadingText: {
    fontSize: 16,
    color: '#444',
    textAlign: 'center',
    marginTop: 24,
  },
  emptyText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginTop: 32,
  },
  emptyContainer: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  giornataCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 18,
    marginBottom: 14,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 6,
    elevation: 2,
  },
  giornataHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  giornataTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1a2e',
  },
  confirmedText: {
    color: '#16a34a',
    fontWeight: '700',
  },
  resultsContainer: {
    marginBottom: 14,
  },
  resultRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#ececec',
  },
  resultName: {
    color: '#334155',
    fontSize: 16,
    flex: 1,
  },
  resultPoints: {
    color: '#0f172a',
    fontSize: 16,
    fontWeight: '700',
  },
  partiteContainer: {
    marginBottom: 14,
  },
  partitaRow: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#ececec',
  },
  partitaText: {
    color: '#0f172a',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  confirmButton: {
    backgroundColor: '#16a34a',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
});
