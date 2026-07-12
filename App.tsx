import React from 'react';
import AppNavigator from './src/navigation/AppNavigator';
import { LegaProvider } from './src/context/LegaContext';

export default function App() {
  return (
    <LegaProvider>
      <AppNavigator />
    </LegaProvider>
  );
}
