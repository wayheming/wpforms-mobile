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
  TextInput,
} from 'react-native';
import { useSites } from '../context/SitesContext';
import { useTheme } from '../context/ThemeContext';
import { Form, EntrySummary, EntryFilter } from '../types';

interface Props {
  form: Form;
  onSelectEntry: (entry: EntrySummary) => void;
  onBack: () => void;
}

export function EntriesScreen({ form, onSelectEntry, onBack }: Props) {
  const { api } = useSites();
  const { colors, isDark } = useTheme();
  const [entries, setEntries] = useState<EntrySummary[]>([]);
  const [filteredEntries, setFilteredEntries] = useState<EntrySummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [total, setTotal] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<EntryFilter>('all');

  const loadEntries = useCallback(async () => {
    if (!api) return;

    try {
      const response = await api.getEntrySummaries({
        form_id: form.id,
        include_fields: true,
        limit: 100,
      });
      setEntries(response.entries);
      setTotal(response.total);
      applyFilters(response.entries, searchQuery, activeFilter);
    } catch (error) {
      Alert.alert('Error', 'Failed to load entries');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [api, form.id]);

  useEffect(() => {
    loadEntries();
  }, [loadEntries]);

  useEffect(() => {
    applyFilters(entries, searchQuery, activeFilter);
  }, [searchQuery, activeFilter, entries]);

  const applyFilters = (
    allEntries: EntrySummary[],
    query: string,
    filter: EntryFilter
  ) => {
    let filtered = [...allEntries];

    // Apply filter
    switch (filter) {
      case 'unread':
        filtered = filtered.filter(e => !e.viewed);
        break;
      case 'starred':
        filtered = filtered.filter(e => e.starred);
        break;
    }

    // Apply search
    if (query.trim()) {
      const lowerQuery = query.toLowerCase();
      filtered = filtered.filter(entry => {
        if (!entry.fields) return false;
        return entry.fields.some(field =>
          field.value?.toLowerCase().includes(lowerQuery)
        );
      });
    }

    setFilteredEntries(filtered);
  };

  const handleRefresh = () => {
    setIsRefreshing(true);
    loadEntries();
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString.replace(' ', 'T'));
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (days === 0) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else if (days === 1) {
      return 'Yesterday';
    } else if (days < 7) {
      return `${days} days ago`;
    }
    return date.toLocaleDateString();
  };

  const getEntryPreview = (entry: EntrySummary) => {
    if (!entry.fields || entry.fields.length === 0) {
      return 'No fields';
    }

    const emailField = entry.fields.find(f => f.type === 'email');
    const nameField = entry.fields.find(f => f.type === 'name');

    if (emailField?.value) return emailField.value;
    if (nameField?.value) return nameField.value;

    return entry.fields[0]?.value || 'No data';
  };

  const renderEntry = ({ item }: { item: EntrySummary }) => (
    <TouchableOpacity
      style={[styles.entryCard, { backgroundColor: colors.card }, !item.viewed && styles.entryUnread]}
      onPress={() => onSelectEntry(item)}
    >
      <View style={styles.entryHeader}>
        <Text style={[styles.entryPreview, { color: colors.text }]} numberOfLines={1}>
          {getEntryPreview(item)}
        </Text>
        <View style={styles.entryIcons}>
          {item.starred && <Text style={styles.starIcon}>★</Text>}
          {!item.viewed && <View style={styles.unreadDot} />}
        </View>
      </View>

      <Text style={[styles.entryDate, { color: colors.textSecondary }]}>{formatDate(item.date)}</Text>

      {item.fields && item.fields.length > 0 && (
        <View style={[styles.fieldsPreview, { borderTopColor: colors.border }]}>
          {item.fields.slice(0, 2).map((field, index) => (
            <Text key={index} style={[styles.fieldPreview, { color: colors.textSecondary }]} numberOfLines={1}>
              {field.name}: {field.value}
            </Text>
          ))}
        </View>
      )}
    </TouchableOpacity>
  );

  if (isLoading) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={onBack} style={styles.backButton}>
          <Text style={[styles.backText, { color: colors.primary }]}>← Back</Text>
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={[styles.headerTitle, { color: colors.text }]} numberOfLines={1}>
            {form.title}
          </Text>
          <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>{total} entries</Text>
        </View>
        <View style={styles.headerRight} />
      </View>

      {/* Search Bar */}
      <View style={[styles.searchContainer, { backgroundColor: colors.card }]}>
        <TextInput
          style={[styles.searchInput, { backgroundColor: colors.inputBackground, color: colors.text }]}
          placeholder="Search entries..."
          placeholderTextColor={colors.textSecondary}
          value={searchQuery}
          onChangeText={setSearchQuery}
          clearButtonMode="while-editing"
        />
      </View>

      {/* Filter Tabs */}
      <View style={[styles.filterTabs, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        {(['all', 'unread', 'starred'] as EntryFilter[]).map((filter) => (
          <TouchableOpacity
            key={filter}
            style={[
              styles.filterTab,
              { backgroundColor: isDark ? '#333' : '#f5f5f5' },
              activeFilter === filter && styles.filterTabActive,
            ]}
            onPress={() => setActiveFilter(filter)}
          >
            <Text
              style={[
                styles.filterTabText,
                { color: colors.textSecondary },
                activeFilter === filter && styles.filterTabTextActive,
              ]}
            >
              {filter.charAt(0).toUpperCase() + filter.slice(1)}
              {filter === 'unread' && entries.filter(e => !e.viewed).length > 0 && (
                ` (${entries.filter(e => !e.viewed).length})`
              )}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={filteredEntries}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderEntry}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
          />
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              {searchQuery || activeFilter !== 'all'
                ? 'No entries match your search'
                : 'No entries yet'}
            </Text>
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
    alignItems: 'center',
    padding: 16,
    paddingTop: 60,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  backButton: {
    width: 60,
  },
  backText: {
    color: '#e27730',
    fontSize: 16,
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#888',
    marginTop: 2,
  },
  headerRight: {
    width: 60,
  },
  searchContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
  },
  searchInput: {
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  filterTabs: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  filterTab: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    marginRight: 8,
    backgroundColor: '#f5f5f5',
  },
  filterTabActive: {
    backgroundColor: '#e27730',
  },
  filterTabText: {
    fontSize: 14,
    color: '#666',
  },
  filterTabTextActive: {
    color: '#fff',
    fontWeight: '600',
  },
  list: {
    padding: 16,
  },
  entryCard: {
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
  entryUnread: {
    borderLeftWidth: 3,
    borderLeftColor: '#e27730',
  },
  entryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  entryPreview: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    flex: 1,
  },
  entryIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 8,
  },
  starIcon: {
    color: '#ffc107',
    fontSize: 16,
    marginRight: 4,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#e27730',
  },
  entryDate: {
    fontSize: 12,
    color: '#888',
    marginBottom: 8,
  },
  fieldsPreview: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  fieldPreview: {
    fontSize: 13,
    color: '#666',
    marginBottom: 2,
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
