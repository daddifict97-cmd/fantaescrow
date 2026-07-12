import React, { createContext, useContext, useState } from 'react';

const LegaContext = createContext(null);

export function LegaProvider({ children }) {
  const [legaAttiva, setLegaAttiva] = useState(null);

  return (
    <LegaContext.Provider value={{ legaAttiva, setLegaAttiva }}>
      {children}
    </LegaContext.Provider>
  );
}

export function useLega() {
  const context = useContext(LegaContext);

  if (!context) {
    throw new Error('useLega deve essere usato all\'interno di LegaProvider');
  }

  return context;
}

export default LegaContext;
