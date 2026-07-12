import { supabase } from './supabase';

// Registra un nuovo utente su Supabase Auth
export const registerUser = async (nome, email, password) => {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        nome,
      },
    },
  });

  return { data, error };
};

// Fa il login su Supabase Auth
export const loginUser = async (email, password) => {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  return { data, error };
};

// Fa il logout
export const logoutUser = async () => {
  const { error } = await supabase.auth.signOut();

  return { data: null, error };
};
