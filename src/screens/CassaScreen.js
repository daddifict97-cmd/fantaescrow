import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Linking, Alert } from 'react-native';
import { supabase } from '../services/supabase';
import { useLega } from '../context/LegaContext';

const PAYMENT_URL = 'https://buy.stripe.com/test_cNi7sMaJk92igirgrr1ZS00';

export default function CassaScreen() {
  const [lega, setLega] = useState(null);
  const [loading, setLoading] = useState(true);
  const { legaAttiva } = useLega();

  useEffect(() => {
    const loadPrimaLega = async () => {
      if (!legaAttiva) {
        setLega(null);
        setLoading(false);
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
          setLoading(false);
          return;
        }

        setLega(legaData);
      } catch (err) {
        Alert.alert('Errore', err.message || 'Si è verificato un errore durante il caricamento della cassa.');
      } finally {
        setLoading(false);
      }
    };

    loadPrimaLega();
  }, [legaAttiva]);

  const handlePayNow = () => {
    Linking.openURL(PAYMENT_URL);
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>Caricamento...</Text>
      </View>
    );
  }

  if (!lega) {
    return (
      <View style={styles.container}>
        <View style={styles.card}>
          <Text style={styles.title}>Cassa</Text>
          <Text style={styles.emptyText}>Seleziona prima una lega dalla schermata Le mie leghe</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Cassa</Text>
        <Text style={styles.legaName}>{lega.nome}</Text>

        <View style={styles.row}>
          <Text style={styles.label}>Quota iscrizione</Text>
          <Text style={styles.amount}>€{lega.quota_iscrizione}</Text>
        </View>

        <TouchableOpacity style={styles.button} onPress={handlePayNow}>
          <Text style={styles.buttonText}>Paga €{lega.quota_iscrizione}</Text>
        </TouchableOpacity>

        <Text style={styles.note}>Pagamento sicuro via Stripe</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f4f7fb',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    paddingTop: 60,
  },
  card: {
    width: '100%',
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 28,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 10 },
    shadowRadius: 24,
    elevation: 8,
  },
  title: {
    fontSize: 30,
    fontWeight: '700',
    color: '#121a39',
    marginBottom: 12,
  },
  legaName: {
    fontSize: 18,
    color: '#374151',
    marginBottom: 20,
    fontWeight: '600',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  label: {
    fontSize: 16,
    color: '#5c6b89',
  },
  amount: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1d4ed8',
  },
  button: {
    backgroundColor: '#16a34a',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  note: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#6b7280',
  },
  emptyText: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
  },
});
