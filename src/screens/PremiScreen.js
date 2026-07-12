import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Alert } from 'react-native';
import { supabase } from '../services/supabase';
import { useLega } from '../context/LegaContext';

const premi = [
  { posizione: '1° posto', percentuale: '50%' },
  { posizione: '2° posto', percentuale: '30%' },
  { posizione: '3° posto', percentuale: '20%' },
];

export default function PremiScreen() {
  const [legaNome, setLegaNome] = useState('Premi');
  const [quotaIscrizione, setQuotaIscrizione] = useState(0);
  const [numeroPartecipanti, setNumeroPartecipanti] = useState(0);
  const { legaAttiva } = useLega();

  useEffect(() => {
    const loadDatiLega = async () => {
      if (!legaAttiva) {
        setLegaNome('Premi');
        setQuotaIscrizione(0);
        setNumeroPartecipanti(0);
        return;
      }

      try {
        const { data: legaData, error: legaError } = await supabase
          .from('leghe')
          .select('nome, quota_iscrizione')
          .eq('id', legaAttiva.id)
          .single();

        if (legaError) {
          Alert.alert('Errore', legaError.message || 'Impossibile recuperare i dettagli della lega.');
          return;
        }

        const { count, error: countError } = await supabase
          .from('partecipanti_lega')
          .select('*', { count: 'exact', head: true })
          .eq('lega_id', legaAttiva.id);

        if (countError) {
          Alert.alert('Errore', countError.message || 'Impossibile contare i partecipanti.');
          return;
        }

        setLegaNome(legaData?.nome || 'Premi');
        setQuotaIscrizione(Number(legaData?.quota_iscrizione || 0));
        setNumeroPartecipanti(count || 0);
      } catch (err) {
        Alert.alert('Errore', err.message || 'Si è verificato un errore durante il caricamento dei premi.');
      }
    };

    loadDatiLega();
  }, [legaAttiva]);

  const montepremiTotale = quotaIscrizione * numeroPartecipanti;

  const getImportoPremio = (percentuale) => {
    const percentualeNumero = Number(percentuale.replace('%', ''));
    return (montepremiTotale * percentualeNumero / 100).toFixed(2);
  };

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
      <Text style={styles.subtitle}>
        Distribuzione per una lega da €{quotaIscrizione || 0} con {numeroPartecipanti || 0} partecipanti
      </Text>

      <View style={styles.summaryCard}>
        <Text style={styles.summaryLabel}>Montepremi totale</Text>
        <Text style={styles.summaryValue}>€{montepremiTotale}</Text>
      </View>

      {premi.map((premio) => (
        <View key={premio.posizione} style={styles.card}>
          <Text style={styles.position}>{premio.posizione}</Text>
          <Text style={styles.percentuale}>{premio.percentuale}</Text>
          <Text style={styles.importo}>€{getImportoPremio(premio.percentuale)}</Text>
        </View>
      ))}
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
    fontSize: 15,
    color: '#666',
    marginBottom: 20,
    textAlign: 'center',
  },
  summaryCard: {
    backgroundColor: '#1a1a2e',
    borderRadius: 14,
    padding: 16,
    marginBottom: 16,
  },
  summaryLabel: {
    color: '#cbd5e1',
    fontSize: 14,
    marginBottom: 4,
  },
  summaryValue: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '700',
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 8,
    elevation: 2,
  },
  position: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1a2e',
    marginBottom: 6,
  },
  percentuale: {
    fontSize: 15,
    color: '#4b5563',
    marginBottom: 4,
  },
  importo: {
    fontSize: 20,
    fontWeight: '700',
    color: '#16a34a',
  },
});