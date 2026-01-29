import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as LocalAuthentication from 'expo-local-authentication';
import { Site } from '../types';
import { WPFormsAPI } from '../api/client';

interface SitesContextType {
  sites: Site[];
  activeSite: Site | null;
  api: WPFormsAPI | null;
  isLoading: boolean;
  isBiometricEnabled: boolean;
  isAuthenticated: boolean;
  addSite: (site: Omit<Site, 'id' | 'addedAt'>) => Promise<boolean>;
  removeSite: (siteId: string) => Promise<void>;
  setActiveSite: (siteId: string) => void;
  updateSiteLastSync: (siteId: string) => Promise<void>;
  toggleBiometric: () => Promise<void>;
  authenticate: () => Promise<boolean>;
  logout: () => void;
}

const SitesContext = createContext<SitesContextType | undefined>(undefined);

const SITES_STORAGE_KEY = '@wpforms_sites';
const ACTIVE_SITE_KEY = '@wpforms_active_site';
const BIOMETRIC_KEY = '@wpforms_biometric';

const SITE_COLORS = ['#e27730', '#3498db', '#2ecc71', '#9b59b6', '#e74c3c', '#1abc9c'];

export function SitesProvider({ children }: { children: ReactNode }) {
  const [sites, setSites] = useState<Site[]>([]);
  const [activeSite, setActiveSiteState] = useState<Site | null>(null);
  const [api, setApi] = useState<WPFormsAPI | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isBiometricEnabled, setIsBiometricEnabled] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (activeSite) {
      setApi(new WPFormsAPI({
        siteUrl: activeSite.url,
        username: activeSite.username,
        appPassword: activeSite.appPassword,
      }));
    } else {
      setApi(null);
    }
  }, [activeSite]);

  const loadData = async () => {
    try {
      const [storedSites, storedActiveSiteId, storedBiometric] = await Promise.all([
        AsyncStorage.getItem(SITES_STORAGE_KEY),
        AsyncStorage.getItem(ACTIVE_SITE_KEY),
        AsyncStorage.getItem(BIOMETRIC_KEY),
      ]);

      const parsedSites: Site[] = storedSites ? JSON.parse(storedSites) : [];
      setSites(parsedSites);

      const biometricEnabled = storedBiometric === 'true';
      setIsBiometricEnabled(biometricEnabled);

      if (parsedSites.length > 0) {
        const active = parsedSites.find(s => s.id === storedActiveSiteId) || parsedSites[0];
        setActiveSiteState(active);

        // If biometric is enabled, require authentication
        if (biometricEnabled) {
          setIsAuthenticated(false);
        } else {
          setIsAuthenticated(true);
        }
      } else {
        setIsAuthenticated(true); // No sites = show add site screen
      }
    } catch (error) {
      console.error('Failed to load sites:', error);
      setIsAuthenticated(true);
    } finally {
      setIsLoading(false);
    }
  };

  const authenticate = async (): Promise<boolean> => {
    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();

      if (!hasHardware || !isEnrolled) {
        setIsAuthenticated(true);
        return true;
      }

      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Authenticate to access WPForms',
        cancelLabel: 'Cancel',
        disableDeviceFallback: false,
      });

      if (result.success) {
        setIsAuthenticated(true);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Authentication error:', error);
      return false;
    }
  };

  const toggleBiometric = async () => {
    const newValue = !isBiometricEnabled;
    setIsBiometricEnabled(newValue);
    await AsyncStorage.setItem(BIOMETRIC_KEY, String(newValue));
  };

  const logout = () => {
    if (isBiometricEnabled) {
      setIsAuthenticated(false);
    }
  };

  const addSite = async (siteData: Omit<Site, 'id' | 'addedAt'>): Promise<boolean> => {
    // Test connection first
    const testApi = new WPFormsAPI({
      siteUrl: siteData.url,
      username: siteData.username,
      appPassword: siteData.appPassword,
    });

    const success = await testApi.testConnection();
    if (!success) return false;

    const newSite: Site = {
      ...siteData,
      id: Date.now().toString(),
      addedAt: new Date().toISOString(),
      color: SITE_COLORS[sites.length % SITE_COLORS.length],
    };

    const updatedSites = [...sites, newSite];
    setSites(updatedSites);
    await AsyncStorage.setItem(SITES_STORAGE_KEY, JSON.stringify(updatedSites));

    // Set as active if it's the first site
    if (sites.length === 0) {
      setActiveSiteState(newSite);
      await AsyncStorage.setItem(ACTIVE_SITE_KEY, newSite.id);
    }

    return true;
  };

  const removeSite = async (siteId: string) => {
    const updatedSites = sites.filter(s => s.id !== siteId);
    setSites(updatedSites);
    await AsyncStorage.setItem(SITES_STORAGE_KEY, JSON.stringify(updatedSites));

    if (activeSite?.id === siteId) {
      const newActive = updatedSites[0] || null;
      setActiveSiteState(newActive);
      if (newActive) {
        await AsyncStorage.setItem(ACTIVE_SITE_KEY, newActive.id);
      } else {
        await AsyncStorage.removeItem(ACTIVE_SITE_KEY);
      }
    }
  };

  const setActiveSite = async (siteId: string) => {
    const site = sites.find(s => s.id === siteId);
    if (site) {
      setActiveSiteState(site);
      await AsyncStorage.setItem(ACTIVE_SITE_KEY, siteId);
    }
  };

  const updateSiteLastSync = async (siteId: string) => {
    const updatedSites = sites.map(s =>
      s.id === siteId ? { ...s, lastSync: new Date().toISOString() } : s
    );
    setSites(updatedSites);
    await AsyncStorage.setItem(SITES_STORAGE_KEY, JSON.stringify(updatedSites));
  };

  return (
    <SitesContext.Provider value={{
      sites,
      activeSite,
      api,
      isLoading,
      isBiometricEnabled,
      isAuthenticated,
      addSite,
      removeSite,
      setActiveSite,
      updateSiteLastSync,
      toggleBiometric,
      authenticate,
      logout,
    }}>
      {children}
    </SitesContext.Provider>
  );
}

export function useSites() {
  const context = useContext(SitesContext);
  if (context === undefined) {
    throw new Error('useSites must be used within a SitesProvider');
  }
  return context;
}
