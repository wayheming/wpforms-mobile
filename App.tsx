import React, { useState, useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SitesProvider, useSites } from './src/context/SitesContext';
import { NotificationsProvider, useNotifications } from './src/context/NotificationsContext';
import { ThemeProvider, useTheme } from './src/context/ThemeContext';
import {
  AuthScreen,
  DashboardScreen,
  EntriesScreen,
  EntryDetailScreen,
  SitesScreen,
  SettingsScreen,
} from './src/screens';
import { Form, EntrySummary } from './src/types';
import { View, ActivityIndicator, StyleSheet, Modal } from 'react-native';

type Screen = 'dashboard' | 'entries' | 'entry';

function AppContent() {
  const { sites, isLoading, isAuthenticated, isBiometricEnabled } = useSites();
  const { setOnNotificationTap } = useNotifications();
  const { colors, isDark } = useTheme();
  const [currentScreen, setCurrentScreen] = useState<Screen>('dashboard');
  const [selectedForm, setSelectedForm] = useState<Form | null>(null);
  const [selectedEntry, setSelectedEntry] = useState<EntrySummary | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [showSites, setShowSites] = useState(false);

  // Handle notification tap - navigate to form entries
  useEffect(() => {
    setOnNotificationTap((data) => {
      if (data.formId && data.formTitle) {
        setSelectedForm({
          id: data.formId,
          title: data.formTitle,
          status: 'publish',
          created: '',
          modified: '',
          author: 0,
        });
        setCurrentScreen('entries');
      }
    });

    return () => setOnNotificationTap(undefined);
  }, [setOnNotificationTap]);

  if (isLoading) {
    return (
      <View style={[styles.loading, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  // Require biometric authentication
  if (isBiometricEnabled && !isAuthenticated && sites.length > 0) {
    return <AuthScreen />;
  }

  // No sites - show sites screen to add first site
  if (sites.length === 0) {
    return <SitesScreen onClose={() => {}} />;
  }

  const handleSelectForm = (form: Form) => {
    setSelectedForm(form);
    setCurrentScreen('entries');
  };

  const handleSelectEntry = (entry: EntrySummary) => {
    setSelectedEntry(entry);
    setCurrentScreen('entry');
  };

  const handleBackToDashboard = () => {
    setSelectedForm(null);
    setSelectedEntry(null);
    setCurrentScreen('dashboard');
  };

  const handleBackToEntries = () => {
    setSelectedEntry(null);
    setCurrentScreen('entries');
  };

  const renderMainContent = () => {
    switch (currentScreen) {
      case 'dashboard':
        return (
          <DashboardScreen
            onOpenSettings={() => setShowSettings(true)}
            onSelectForm={handleSelectForm}
          />
        );
      case 'entries':
        return selectedForm ? (
          <EntriesScreen
            form={selectedForm}
            onSelectEntry={handleSelectEntry}
            onBack={handleBackToDashboard}
          />
        ) : null;
      case 'entry':
        return selectedEntry ? (
          <EntryDetailScreen
            entrySummary={selectedEntry}
            onBack={handleBackToEntries}
          />
        ) : null;
      default:
        return null;
    }
  };

  return (
    <>
      {renderMainContent()}

      {/* Settings Modal */}
      <Modal
        visible={showSettings}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowSettings(false)}
      >
        <SettingsScreen
          onClose={() => setShowSettings(false)}
          onOpenSites={() => {
            setShowSettings(false);
            setShowSites(true);
          }}
        />
      </Modal>

      {/* Sites Modal */}
      <Modal
        visible={showSites}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowSites(false)}
      >
        <SitesScreen onClose={() => setShowSites(false)} />
      </Modal>
    </>
  );
}

function AppWithTheme() {
  const { isDark } = useTheme();
  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <AppContent />
    </>
  );
}

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <SitesProvider>
            <NotificationsProvider>
              <AppWithTheme />
            </NotificationsProvider>
          </SitesProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
});
