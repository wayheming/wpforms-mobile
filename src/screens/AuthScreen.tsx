import React, { useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useSites } from '../context/SitesContext';
import { useTheme } from '../context/ThemeContext';

export function AuthScreen() {
  const { authenticate, isLoading } = useSites();
  const { colors } = useTheme();

  useEffect(() => {
    // Auto-trigger authentication on mount
    authenticate();
  }, []);

  if (isLoading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.content}>
        <Text style={styles.logo}>🔒</Text>
        <Text style={[styles.title, { color: colors.primary }]}>WPForms</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>Authenticate to continue</Text>

        <TouchableOpacity style={[styles.button, { backgroundColor: colors.primary }]} onPress={authenticate}>
          <Text style={styles.buttonText}>Unlock with Face ID</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    alignItems: 'center',
    padding: 40,
  },
  logo: {
    fontSize: 64,
    marginBottom: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#e27730',
  },
  subtitle: {
    fontSize: 16,
    color: '#888',
    marginTop: 8,
    marginBottom: 40,
  },
  button: {
    backgroundColor: '#e27730',
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 12,
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
});
