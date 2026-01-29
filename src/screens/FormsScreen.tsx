import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import { useSites } from '../context/SitesContext';
import { Form, FormStats } from '../types';

interface FormWithStats extends Form {
  stats?: FormStats;
}

interface Props {
  onSelectForm: (form: Form) => void;
  onOpenSettings: () => void;
  onOpenDashboard: () => void;
}

export function FormsScreen({ onSelectForm, onOpenSettings, onOpenDashboard }: Props) {
  const { api, activeSite, updateSiteLastSync } = useSites();
  const [forms, setForms] = useState<FormWithStats[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadForms = useCallback(async () => {
    if (!api) return;

    try {
      const response = await api.listForms({ status: 'publish' });

      // Load stats for each form
      const formsWithStats = await Promise.all(
        response.forms.map(async (form) => {
          try {
            const stats = await api.getFormStats(form.id);
            return { ...form, stats };
          } catch {
            return form;
          }
        })
      );

      setForms(formsWithStats);

      // Update last sync time
      if (activeSite) {
        updateSiteLastSync(activeSite.id);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to load forms');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [api, activeSite]);

  useEffect(() => {
    loadForms();
  }, [loadForms]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    loadForms();
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString.replace(' ', 'T'));
    return date.toLocaleDateString();
  };

  const renderForm = ({ item }: { item: FormWithStats }) => (
    <TouchableOpacity
      style={styles.formCard}
      onPress={() => onSelectForm(item)}
    >
      <View style={styles.formHeader}>
        <Text style={styles.formTitle} numberOfLines={1}>
          {item.title}
        </Text>
        {item.stats && item.stats.unread_entries > 0 && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{item.stats.unread_entries}</Text>
          </View>
        )}
      </View>

      <View style={styles.formMeta}>
        <Text style={styles.formMetaText}>
          Modified: {formatDate(item.modified)}
        </Text>
        {item.stats && (
          <Text style={styles.formMetaText}>
            {item.stats.total_entries} entries
          </Text>
        )}
      </View>
    </TouchableOpacity>
  );

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#e27730" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onOpenSettings}>
          <Text style={styles.headerButton}>⚙️</Text>
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Forms</Text>
          {activeSite && (
            <Text style={styles.headerSubtitle}>{activeSite.name}</Text>
          )}
        </View>
        <TouchableOpacity onPress={onOpenDashboard}>
          <Text style={styles.headerButton}>📊</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={forms}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderForm}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor="#e27730"
          />
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No forms found</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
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
  headerButton: {
    fontSize: 24,
    padding: 4,
  },
  headerCenter: {
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#888',
    marginTop: 2,
  },
  list: {
    padding: 16,
  },
  formCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  formHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  formTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    flex: 1,
  },
  badge: {
    backgroundColor: '#e27730',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginLeft: 8,
  },
  badgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  formMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  formMetaText: {
    fontSize: 14,
    color: '#888',
  },
  empty: {
    alignItems: 'center',
    padding: 40,
  },
  emptyText: {
    fontSize: 16,
    color: '#888',
  },
});
