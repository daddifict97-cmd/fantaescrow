import React, { useState, useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../services/supabase';
import HomeScreen from '../screens/HomeScreen';
import ClassificaScreen from '../screens/ClassificaScreen';
import CassaScreen from '../screens/CassaScreen';
import PremiScreen from '../screens/PremiScreen';
import CreaLegaScreen from '../screens/CreaLegaScreen';
import UniscitiLegaScreen from '../screens/UniścitiLegaScreen';
import MiaLegaScreen from '../screens/MiaLegaScreen';
import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import ForgotPasswordScreen from '../screens/ForgotPasswordScreen';
import ResetPasswordScreen from '../screens/ResetPasswordScreen';
import InserisciRisultatiScreen from '../screens/InserisciRisultatiScreen';
import ConfermaRisultatiScreen from '../screens/ConfermaRisultatiScreen';
import CalendarioScreen from '../screens/CalendarioScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function TabNavigator() {
  return (
    <Tab.Navigator screenOptions={({ route }) => ({
      tabBarIcon: ({ color, size }) => {
        const icons = { Home: 'home-outline', Classifica: 'list-outline', Cassa: 'wallet-outline', Premi: 'trophy-outline', CreaLega: 'add-circle-outline', Unisciti: 'enter-outline' };
        return <Ionicons name={icons[route.name]} size={size} color={color} />;
      },
      tabBarActiveTintColor: '#1a1a2e',
      tabBarInactiveTintColor: '#999',
      headerShown: false,
    })}>
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Classifica" component={ClassificaScreen} />
      <Tab.Screen name="Cassa" component={CassaScreen} />
      <Tab.Screen name="Premi" component={PremiScreen} />
      <Tab.Screen name="CreaLega" component={CreaLegaScreen} options={{ tabBarLabel: 'Crea Lega' }} />
      <Tab.Screen name="Unisciti" component={UniscitiLegaScreen} options={{ tabBarLabel: 'Unisciti' }} />
    </Tab.Navigator>
  );
}

function AuthStackNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Register" component={RegisterScreen} />
      <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
      <Stack.Screen name="ResetPassword" component={ResetPasswordScreen} />
    </Stack.Navigator>
  );
}

export default function AppNavigator() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setSession(session);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (loading) return null;

  return (
    <NavigationContainer>
      {session ? (
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Main" component={TabNavigator} />
          <Stack.Screen name="CreaLega" component={CreaLegaScreen} />
          <Stack.Screen name="UniścitiLega" component={UniscitiLegaScreen} />
          <Stack.Screen name="MiaLega" component={MiaLegaScreen} />
          <Stack.Screen name="InserisciRisultati" component={InserisciRisultatiScreen} />
          <Stack.Screen name="ConfermaRisultati" component={ConfermaRisultatiScreen} />
          <Stack.Screen name="Calendario" component={CalendarioScreen} />
        </Stack.Navigator>
      ) : (
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Auth" component={AuthStackNavigator} />
        </Stack.Navigator>
      )}
    </NavigationContainer>
  );
}
