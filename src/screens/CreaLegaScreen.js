import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Keyboard,
  Alert,
  StyleSheet,
  ScrollView,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { supabase } from '../services/supabase';

export default function CreaLegaScreen() {
  const [nomeLega, setNomeLega] = useState('');
  const [quotaIscrizione, setQuotaIscrizione] = useState('50');
  const [modalita, setModalita] = useState('punti');
  const [fasciaBaseline, setFasciaBaseline] = useState('');
  const [fasciaPuntiPerGol, setFasciaPuntiPerGol] = useState('');

  const generaCodiceInvito = () => {
    const chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    let codice = '';

    for (let i = 0; i < 6; i += 1) {
      codice += chars[Math.floor(Math.random() * chars.length)];
    }

    return codice;
  };

  const handleCreaLega = async () => {
    if (!nomeLega.trim()) {
      Alert.alert('Errore', 'Inserisci il nome della lega.');
      return;
    }

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        Alert.alert('Errore', 'Devi essere autenticato per creare una lega.');
        return;
      }

      const codiceInvito = generaCodiceInvito();

      if (modalita === 'testa_a_testa' && (!fasciaBaseline.trim() || !fasciaPuntiPerGol.trim())) {
        Alert.alert('Errore', 'Inserisci i valori delle fasce gol.');
        return;
      }

      const { data: legaData, error: legaError } = await supabase
        .from('leghe')
        .insert({
          nome: nomeLega.trim(),
          quota_iscrizione: Number(quotaIscrizione) || 50,
          admin_id: user.id,
          codice_invito: codiceInvito,
          modalita,
          fascia_baseline: modalita === 'testa_a_testa' ? Number(fasciaBaseline) : null,
          fascia_punti_per_gol: modalita === 'testa_a_testa' ? Number(fasciaPuntiPerGol) : null,
        })
        .select('id')
        .single();

      if (legaError || !legaData) {
        Alert.alert('Errore', legaError?.message || 'Impossibile creare la lega.');
        return;
      }

      const { error: partecipanteError } = await supabase.from('partecipanti_lega').insert({
        lega_id: legaData.id,
        utente_id: user.id,
      });

      if (partecipanteError) {
        Alert.alert('Errore', partecipanteError.message);
        return;
      }

      Alert.alert(
        'Lega creata!',
        `Codice invito: ${codiceInvito}`,
        [
          {
            text: 'Copia codice',
            onPress: async () => {
              await Clipboard.setStringAsync(codiceInvito);
              Alert.alert('Codice copiato negli appunti!');
            },
          },
          { text: 'OK' },
        ]
      );
      setNomeLega('');
      setQuotaIscrizione('50');
      setModalita('punti');
      setFasciaBaseline('');
      setFasciaPuntiPerGol('');
    } catch (err) {
      Alert.alert('Errore', err.message || 'Si è verificato un errore durante la creazione della lega.');
    }
  };

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.title}>Crea la tua Lega</Text>

        <TextInput
        style={styles.input}
        placeholder="Nome della lega"
        value={nomeLega}
        onChangeText={setNomeLega}
        autoCapitalize="words"
      />

      <TextInput
        style={styles.input}
        placeholder="Quota iscrizione"
        value={quotaIscrizione}
        onChangeText={setQuotaIscrizione}
        keyboardType="numeric"
      />

      <View style={styles.toggleContainer}>
        <TouchableOpacity
          style={[
            styles.toggleButton,
            modalita === 'punti' && styles.toggleButtonActive,
          ]}
          onPress={() => setModalita('punti')}
        >
          <Text style={styles.toggleText}>Classifica a punti</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.toggleButton,
            modalita === 'testa_a_testa' && styles.toggleButtonActive,
          ]}
          onPress={() => setModalita('testa_a_testa')}
        >
          <Text style={styles.toggleText}>Testa a testa</Text>
        </TouchableOpacity>
      </View>

      {modalita === 'testa_a_testa' && (
        <>
          <TextInput
            style={styles.input}
            placeholder="Punteggio base (es. 66)"
            value={fasciaBaseline}
            onChangeText={setFasciaBaseline}
            keyboardType="numeric"
          />
          <TextInput
            style={styles.input}
            placeholder="Punti per ogni gol (es. 4)"
            value={fasciaPuntiPerGol}
            onChangeText={setFasciaPuntiPerGol}
            keyboardType="numeric"
          />
        </>
      )}

      <TouchableOpacity style={styles.button} onPress={handleCreaLega}>
        <Text style={styles.buttonText}>Crea Lega</Text>
      </TouchableOpacity>
    </ScrollView>
  </TouchableWithoutFeedback>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 24,
    justifyContent: 'center',
    paddingTop: 60,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 24,
    textAlign: 'center',
  },
  input: {
    height: 48,
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 10,
    paddingHorizontal: 14,
    marginBottom: 16,
    backgroundColor: '#f9fafb',
  },
  button: {
    height: 50,
    borderRadius: 10,
    backgroundColor: '#22c55e',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  toggleContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  toggleButton: {
    flex: 1,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 10,
    backgroundColor: '#f3f4f6',
    marginHorizontal: 4,
  },
  toggleButtonActive: {
    backgroundColor: '#22c55e',
  },
  toggleText: {
    color: '#111827',
    fontWeight: '600',
  },
});
