import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Switch,
  Alert,
} from 'react-native';
import { useSites } from '../context/SitesContext';
import { useNotifications } from '../context/NotificationsContext';
import { useTheme } from '../context/ThemeContext';

type ThemeMode = 'light' | 'dark' | 'system';

interface Props {
  onClose: () => void;
  onOpenSites: () => void;
}

export function SettingsScreen({ onClose, onOpenSites }: Props) {
  const { sites, activeSite, isBiometricEnabled, toggleBiometric, logout } = useSites();
  const { isEnabled, checkInterval, toggleNotifications, setCheckInterval } = useNotifications();
  const { colors, isDark, themeMode, setThemeMode } = useTheme();

  const themeOptions: { label: string; value: ThemeMode }[] = [
    { label: 'Light', value: 'light' },
    { label: 'Dark', value: 'dark' },
    { label: 'System', value: 'system' },
  ];

  const handleLogout = () => {
    Alert.alert(
      'Lock App',
      'You will need to authenticate again to access the app.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Lock', onPress: logout },
      ]
    );
  };

  const intervalOptions = [
    { label: '5 seconds', value: 5 },
    { label: '10 seconds', value: 10 },
    { label: '15 seconds', value: 15 },
    { label: '30 seconds', value: 30 },
    { label: '1 minute', value: 60 },
    { label: '5 minutes', value: 300 },
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={onClose}>
          <Text style={[styles.closeText, { color: colors.textSecondary }]}>Close</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Settings</Text>
        <View style={{ width: 50 }} />
      </View>

      <ScrollView style={styles.content}>
        {/* Sites Section */}
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>Sites</Text>
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <TouchableOpacity style={[styles.row, { borderBottomColor: colors.border }]} onPress={onOpenSites}>
            <Text style={[styles.rowLabel, { color: colors.text }]}>Manage Sites</Text>
            <Text style={[styles.rowValue, { color: colors.textSecondary }]}>{sites.length} connected →</Text>
          </TouchableOpacity>
          {activeSite && (
            <View style={styles.rowNoBorder}>
              <Text style={[styles.rowLabel, { color: colors.text }]}>Active Site</Text>
              <Text style={[styles.rowValue, { color: colors.textSecondary }]}>{activeSite.name}</Text>
            </View>
          )}
        </View>

        {/* Security Section */}
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>Security</Text>
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <View style={styles.switchRow}>
            <Text style={[styles.rowLabel, { color: colors.text }]}>Biometric Lock</Text>
            <Switch
              value={isBiometricEnabled}
              onValueChange={toggleBiometric}
              trackColor={{ false: isDark ? '#555' : '#ddd', true: colors.primary }}
              thumbColor="#fff"
            />
          </View>
          <Text style={[styles.hintText, { color: colors.textSecondary }]}>
            Require Face ID or Touch ID to access the app
          </Text>
          {isBiometricEnabled && (
            <TouchableOpacity
              style={styles.rowNoBorder}
              onPress={handleLogout}
            >
              <Text style={styles.rowLabelDanger}>Lock App Now</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Notifications Section */}
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>Notifications</Text>
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <View style={styles.switchRow}>
            <Text style={[styles.rowLabel, { color: colors.text }]}>Auto-refresh</Text>
            <Switch
              value={isEnabled}
              onValueChange={toggleNotifications}
              trackColor={{ false: isDark ? '#555' : '#ddd', true: colors.primary }}
              thumbColor="#fff"
            />
          </View>
          <Text style={[styles.hintText, { color: colors.textSecondary }]}>
            Automatically check for new entries and show notifications
          </Text>

          {isEnabled && (
            <View style={[styles.intervalSection, { borderTopColor: colors.border }]}>
              <Text style={[styles.intervalTitle, { color: colors.text }]}>Check Interval</Text>
              <View style={styles.intervalOptions}>
                {intervalOptions.map((option) => (
                  <TouchableOpacity
                    key={option.value}
                    style={[
                      styles.intervalOption,
                      { backgroundColor: isDark ? '#333' : '#f5f5f5' },
                      checkInterval === option.value && styles.intervalOptionActive,
                    ]}
                    onPress={() => setCheckInterval(option.value)}
                  >
                    <Text
                      style={[
                        styles.intervalOptionText,
                        { color: colors.textSecondary },
                        checkInterval === option.value && styles.intervalOptionTextActive,
                      ]}
                    >
                      {option.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}
        </View>

        {/* Appearance Section */}
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>Appearance</Text>
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <Text style={[styles.themeTitle, { color: colors.text }]}>Theme</Text>
          <View style={styles.themeOptions}>
            {themeOptions.map((option) => (
              <TouchableOpacity
                key={option.value}
                style={[
                  styles.themeOption,
                  { backgroundColor: isDark ? '#333' : '#f5f5f5' },
                  themeMode === option.value && styles.themeOptionActive,
                ]}
                onPress={() => setThemeMode(option.value)}
              >
                <Text
                  style={[
                    styles.themeOptionText,
                    { color: colors.textSecondary },
                    themeMode === option.value && styles.themeOptionTextActive,
                  ]}
                >
                  {option.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* About Section */}
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>About</Text>
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <View style={[styles.row, { borderBottomColor: colors.border }]}>
            <Text style={[styles.rowLabel, { color: colors.text }]}>Version</Text>
            <Text style={[styles.rowValue, { color: colors.textSecondary }]}>1.0.0</Text>
          </View>
          <View style={styles.rowNoBorder}>
            <Text style={[styles.rowLabel, { color: colors.text }]}>WPForms Mobile</Text>
            <Text style={[styles.rowValue, { color: colors.textSecondary }]}>Expo + React Native</Text>
          </View>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    paddingTop: 60,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  closeText: {
    color: '#888',
    fontSize: 16,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  content: {
    flex: 1,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#888',
    marginTop: 24,
    marginBottom: 8,
    marginHorizontal: 16,
    textTransform: 'uppercase',
  },
  card: {
    backgroundColor: '#fff',
    marginHorizontal: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  rowNoBorder: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    paddingBottom: 8,
  },
  rowLabel: {
    fontSize: 16,
    color: '#333',
  },
  rowLabelDanger: {
    fontSize: 16,
    color: '#e74c3c',
  },
  rowValue: {
    fontSize: 16,
    color: '#888',
  },
  hintText: {
    fontSize: 12,
    color: '#888',
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  intervalSection: {
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    padding: 16,
  },
  intervalTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  intervalOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  intervalOption: {
    backgroundColor: '#f5f5f5',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    marginRight: 8,
    marginBottom: 8,
  },
  intervalOptionActive: {
    backgroundColor: '#e27730',
  },
  intervalOptionText: {
    fontSize: 14,
    color: '#666',
  },
  intervalOptionTextActive: {
    color: '#fff',
    fontWeight: '600',
  },
  themeTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    padding: 16,
    paddingBottom: 12,
  },
  themeOptions: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  themeOption: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    paddingVertical: 12,
    borderRadius: 8,
    marginHorizontal: 4,
    alignItems: 'center',
  },
  themeOptionActive: {
    backgroundColor: '#e27730',
  },
  themeOptionText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  themeOptionTextActive: {
    color: '#fff',
    fontWeight: '600',
  },
});
