import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Credentials } from '../types';
import { WPFormsAPI } from '../api/client';

interface AuthContextType {
  credentials: Credentials | null;
  api: WPFormsAPI | null;
  isLoading: boolean;
  login: (credentials: Credentials) => Promise<boolean>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const STORAGE_KEY = '@wpforms_credentials';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [credentials, setCredentials] = useState<Credentials | null>(null);
  const [api, setApi] = useState<WPFormsAPI | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadStoredCredentials();
  }, []);

  const loadStoredCredentials = async () => {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      if (stored) {
        const creds = JSON.parse(stored) as Credentials;
        setCredentials(creds);
        setApi(new WPFormsAPI(creds));
      }
    } catch (error) {
      console.error('Failed to load credentials:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (creds: Credentials): Promise<boolean> => {
    const client = new WPFormsAPI(creds);
    const success = await client.testConnection();

    if (success) {
      setCredentials(creds);
      setApi(client);
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(creds));
    }

    return success;
  };

  const logout = async () => {
    setCredentials(null);
    setApi(null);
    await AsyncStorage.removeItem(STORAGE_KEY);
  };

  return (
    <AuthContext.Provider value={{ credentials, api, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
