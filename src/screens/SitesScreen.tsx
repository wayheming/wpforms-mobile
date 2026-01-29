import React, { useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Alert,
  TextInput,
  Modal,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { useSites } from '../context/SitesContext';
import { useTheme } from '../context/ThemeContext';
import { Site } from '../types';

interface Props {
  onClose: () => void;
}

export function SitesScreen({ onClose }: Props) {
  const { sites, activeSite, addSite, removeSite, setActiveSite } = useSites();
  const { colors, isDark } = useTheme();
  const [showAddModal, setShowAddModal] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [newSite, setNewSite] = useState({
    name: '',
    url: '',
    username: '',
    appPassword: '',
  });

  const handleAddSite = async () => {
    if (!newSite.name || !newSite.url || !newSite.username || !newSite.appPassword) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    setIsAdding(true);
    const success = await addSite(newSite);
    setIsAdding(false);

    if (success) {
      setShowAddModal(false);
      setNewSite({ name: '', url: '', username: '', appPassword: '' });
    } else {
      Alert.alert('Connection Failed', 'Could not connect to the site. Please check your credentials.');
    }
  };

  const handleRemoveSite = (site: Site) => {
    Alert.alert(
      'Remove Site',
      `Are you sure you want to remove "${site.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => removeSite(site.id),
        },
      ]
    );
  };

  const renderSite = ({ item }: { item: Site }) => {
    const isActive = activeSite?.id === item.id;

    return (
      <View style={[styles.siteCard, { backgroundColor: colors.card }, isActive && styles.siteCardActive]}>
        <TouchableOpacity
          style={styles.siteCardContent}
          onPress={() => {
            setActiveSite(item.id);
            onClose();
          }}
        >
          <View style={[styles.siteColor, { backgroundColor: item.color || colors.primary }]} />
          <View style={styles.siteInfo}>
            <Text style={[styles.siteName, { color: colors.text }]}>{item.name}</Text>
            <Text style={[styles.siteUrl, { color: colors.textSecondary }]}>{item.url}</Text>
            {item.lastSync && (
              <Text style={[styles.siteSync, { color: isDark ? '#777' : '#aaa' }]}>
                Last sync: {new Date(item.lastSync).toLocaleString()}
              </Text>
            )}
          </View>
          {isActive && (
            <View style={styles.activeBadge}>
              <Text style={styles.activeBadgeText}>Active</Text>
            </View>
          )}
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.deleteButton}
          onPress={() => handleRemoveSite(item)}
        >
          <Text style={[styles.deleteButtonText, { color: isDark ? '#666' : '#ccc' }]}>×</Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={onClose}>
          <Text style={[styles.closeText, { color: colors.textSecondary }]}>Close</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Sites</Text>
        <TouchableOpacity onPress={() => setShowAddModal(true)}>
          <Text style={[styles.addText, { color: colors.primary }]}>+ Add</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={sites}
        keyExtractor={(item) => item.id}
        renderItem={renderSite}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={[styles.emptyText, { color: colors.text }]}>No sites added yet</Text>
            <Text style={[styles.emptyHint, { color: colors.textSecondary }]}>
              Tap "+ Add" to connect your first WordPress site
            </Text>
          </View>
        }
      />


      {/* Add Site Modal */}
      <Modal
        visible={showAddModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowAddModal(false)}
      >
        <KeyboardAvoidingView
          style={[styles.modalContainer, { backgroundColor: colors.card }]}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
            <TouchableOpacity onPress={() => setShowAddModal(false)}>
              <Text style={[styles.modalCancel, { color: colors.textSecondary }]}>Cancel</Text>
            </TouchableOpacity>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Add Site</Text>
            <TouchableOpacity onPress={handleAddSite} disabled={isAdding}>
              {isAdding ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <Text style={[styles.modalSave, { color: colors.primary }]}>Save</Text>
              )}
            </TouchableOpacity>
          </View>

          <View style={styles.modalContent}>
            <Text style={[styles.inputLabel, { color: colors.text }]}>Site Name</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.inputBackground, color: colors.text, borderColor: colors.border }]}
              value={newSite.name}
              onChangeText={(text) => setNewSite({ ...newSite, name: text })}
              placeholder="My WordPress Site"
              placeholderTextColor={colors.textSecondary}
            />

            <Text style={[styles.inputLabel, { color: colors.text }]}>Site URL</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.inputBackground, color: colors.text, borderColor: colors.border }]}
              value={newSite.url}
              onChangeText={(text) => setNewSite({ ...newSite, url: text })}
              placeholder="https://example.com"
              placeholderTextColor={colors.textSecondary}
              autoCapitalize="none"
              keyboardType="url"
            />

            <Text style={[styles.inputLabel, { color: colors.text }]}>Username</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.inputBackground, color: colors.text, borderColor: colors.border }]}
              value={newSite.username}
              onChangeText={(text) => setNewSite({ ...newSite, username: text })}
              placeholder="admin"
              placeholderTextColor={colors.textSecondary}
              autoCapitalize="none"
            />

            <Text style={[styles.inputLabel, { color: colors.text }]}>Application Password</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.inputBackground, color: colors.text, borderColor: colors.border }]}
              value={newSite.appPassword}
              onChangeText={(text) => setNewSite({ ...newSite, appPassword: text })}
              placeholder="xxxx xxxx xxxx xxxx"
              placeholderTextColor={colors.textSecondary}
              autoCapitalize="none"
              secureTextEntry
            />

            <Text style={[styles.inputHint, { color: colors.textSecondary }]}>
              Generate an Application Password in WordPress:{'\n'}
              Users → Profile → Application Passwords
            </Text>
          </View>
        </KeyboardAvoidingView>
      </Modal>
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
  addText: {
    color: '#e27730',
    fontSize: 16,
    fontWeight: '600',
  },
  list: {
    padding: 16,
  },
  siteCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    marginBottom: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  siteCardContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  siteCardActive: {
    borderWidth: 2,
    borderColor: '#e27730',
  },
  deleteButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  deleteButtonText: {
    fontSize: 28,
    color: '#ccc',
    fontWeight: '300',
  },
  siteColor: {
    width: 6,
    height: '100%',
    minHeight: 80,
  },
  siteInfo: {
    flex: 1,
    padding: 16,
  },
  siteName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  siteUrl: {
    fontSize: 14,
    color: '#888',
    marginTop: 4,
  },
  siteSync: {
    fontSize: 12,
    color: '#aaa',
    marginTop: 4,
  },
  activeBadge: {
    backgroundColor: '#e27730',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginRight: 16,
  },
  activeBadgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  empty: {
    alignItems: 'center',
    padding: 40,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  emptyHint: {
    fontSize: 14,
    color: '#888',
    marginTop: 8,
    textAlign: 'center',
  },
  // Modal styles
  modalContainer: {
    flex: 1,
    backgroundColor: '#fff',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  modalCancel: {
    color: '#888',
    fontSize: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  modalSave: {
    color: '#e27730',
    fontSize: 16,
    fontWeight: '600',
  },
  modalContent: {
    padding: 16,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
    marginTop: 16,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#fafafa',
  },
  inputHint: {
    fontSize: 12,
    color: '#888',
    marginTop: 20,
    textAlign: 'center',
    lineHeight: 18,
  },
});
