import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  Dimensions,
  TouchableOpacity,
  Image,
} from 'react-native';
import { useSites } from '../context/SitesContext';
import { useNotifications } from '../context/NotificationsContext';
import { useTheme } from '../context/ThemeContext';
import { FormStats, Form } from '../types';

const { width } = Dimensions.get('window');

interface FormWithStats {
  form: Form;
  stats: FormStats;
}

interface Props {
  onOpenSettings: () => void;
  onSelectForm: (form: Form) => void;
}

export function DashboardScreen({ onOpenSettings, onSelectForm }: Props) {
  const { api, activeSite } = useSites();
  const { setOnNewEntries, isEnabled, secondsUntilNextCheck } = useNotifications();
  const { colors, isDark } = useTheme();
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [totalEntries, setTotalEntries] = useState(0);
  const [unreadEntries, setUnreadEntries] = useState(0);
  const [starredEntries, setStarredEntries] = useState(0);
  const [totalForms, setTotalForms] = useState(0);
  const [formStats, setFormStats] = useState<FormWithStats[]>([]);
  const [entriesByDay, setEntriesByDay] = useState<{ date: string; count: number }[]>([]);

  const loadDashboard = useCallback(async () => {
    if (!api) {
      setIsLoading(false);
      return;
    }

    try {
      const formsResponse = await api.listForms({ status: 'publish' });

      let total = 0;
      let unread = 0;
      let starred = 0;
      const stats: FormWithStats[] = [];

      for (const form of formsResponse.forms) {
        try {
          const formStat = await api.getFormStats(form.id);
          total += formStat.total_entries;
          unread += formStat.unread_entries;
          starred += formStat.starred_entries;
          stats.push({ form, stats: formStat });
        } catch (e) {
          // Skip forms without stats
        }
      }

      setTotalForms(formsResponse.forms.length);
      setTotalEntries(total);
      setUnreadEntries(unread);
      setStarredEntries(starred);
      setFormStats(stats);

      // Get entries from last 7 days for chart
      const days: { date: string; count: number }[] = [];
      const today = new Date();

      for (let i = 6; i >= 0; i--) {
        const date = new Date(today);
        date.setDate(date.getDate() - i);
        // Format as YYYY-MM-DD in local timezone
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        const dateStr = `${year}-${month}-${day}`;
        days.push({ date: dateStr, count: 0 });
      }

      // Get recent entries to count by day (using getEntrySummaries per form)
      for (const form of formsResponse.forms) {
        try {
          const entriesResponse = await api.getEntrySummaries({
            form_id: form.id,
            limit: 50,
            include_fields: false,
          });

          for (const entry of entriesResponse.entries) {
            // Entry date format: "2026-01-27 19:53:49"
            const entryDate = entry.date.split(' ')[0];
            const dayEntry = days.find(d => d.date === entryDate);
            if (dayEntry) {
              dayEntry.count++;
            }
          }
        } catch (e) {
          // Skip forms with errors
        }
      }

      setEntriesByDay(days);
    } catch (error) {
      console.error('Failed to load dashboard:', error);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [api]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  // Auto-refresh when new entries arrive
  useEffect(() => {
    setOnNewEntries(() => {
      loadDashboard();
    });
    return () => setOnNewEntries(undefined);
  }, [setOnNewEntries, loadDashboard]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    loadDashboard();
  };

  const getMaxCount = () => {
    return Math.max(...entriesByDay.map(d => d.count), 1);
  };

  const formatDayLabel = (dateStr: string) => {
    const [year, month, day] = dateStr.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (date.getTime() === today.getTime()) {
      return 'Today';
    }
    return date.toLocaleDateString('en-US', { weekday: 'short' });
  };

  if (isLoading) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.headerBackground }]}>
        <View style={styles.logoContainer}>
          <Image
            source={require('../../assets/sullie.png')}
            style={styles.sullieLogo}
            resizeMode="contain"
          />
        </View>
        <View style={styles.headerCenter}>
          <Text style={[styles.siteName, { color: colors.headerText }]}>{activeSite?.name || 'Dashboard'}</Text>
          <Text style={[styles.siteUrl, { color: isDark ? 'rgba(255,255,255,0.7)' : 'rgba(255,255,255,0.8)' }]}>{activeSite?.url}</Text>
        </View>
        <TouchableOpacity onPress={onOpenSettings} style={styles.settingsButton}>
          <View style={styles.settingsIcon}>
            <View style={[styles.settingsIconDot, { backgroundColor: colors.headerText }]} />
            <View style={[styles.settingsIconDot, { backgroundColor: colors.headerText }]} />
            <View style={[styles.settingsIconDot, { backgroundColor: colors.headerText }]} />
          </View>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
          />
        }
      >
        {/* Stats Cards */}
        <View style={styles.statsGrid}>
          <View style={[styles.statCard, { backgroundColor: colors.card }]}>
            <Text style={[styles.statNumber, { color: colors.text }]}>{totalEntries}</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Total Entries</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: colors.card }]}>
            <Text style={[styles.statNumber, styles.statNumberUnread]}>
              {unreadEntries}
            </Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Unread</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: colors.card }]}>
            <Text style={[styles.statNumber, styles.statNumberStarred]}>
              {starredEntries}
            </Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Starred</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: colors.card }]}>
            <Text style={[styles.statNumber, { color: colors.text }]}>{totalForms}</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Forms</Text>
          </View>
        </View>

        {/* Chart */}
        <View style={[styles.chartCard, { backgroundColor: colors.card }]}>
          <Text style={[styles.chartTitle, { color: colors.text }]}>Entries This Week</Text>
          <View style={styles.chart}>
            {entriesByDay.map((day, index) => (
              <View key={index} style={styles.chartBar}>
                <View style={[styles.barContainer, { backgroundColor: isDark ? '#333' : '#f0f0f0' }]}>
                  <View
                    style={[
                      styles.bar,
                      {
                        height: `${(day.count / getMaxCount()) * 100}%`,
                        minHeight: day.count > 0 ? 4 : 0,
                      },
                    ]}
                  />
                </View>
                <Text style={[styles.barLabel, { color: colors.textSecondary }]}>{formatDayLabel(day.date)}</Text>
                <Text style={[styles.barCount, { color: colors.text }]}>{day.count}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Forms List */}
        <View style={[styles.formsCard, { backgroundColor: colors.card }]}>
          <Text style={[styles.formsTitle, { color: colors.text }]}>Forms</Text>
          {formStats.length === 0 ? (
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>No forms found</Text>
          ) : (
            formStats.map((item, index) => (
              <TouchableOpacity
                key={index}
                style={[
                  styles.formRow,
                  { borderBottomColor: colors.border },
                  index === formStats.length - 1 && styles.formRowLast,
                ]}
                onPress={() => onSelectForm(item.form)}
              >
                <Text style={[styles.formName, { color: colors.text }]} numberOfLines={1}>
                  {item.form.title}
                </Text>
                <View style={styles.formStatsRow}>
                  <Text style={[styles.formStat, { color: colors.textSecondary }]}>
                    {item.stats.total_entries} entries
                  </Text>
                  {item.stats.unread_entries > 0 && (
                    <View style={styles.unreadBadge}>
                      <Text style={styles.unreadBadgeText}>
                        {item.stats.unread_entries} new
                      </Text>
                    </View>
                  )}
                  <Text style={[styles.arrow, { color: colors.textSecondary }]}>→</Text>
                </View>
              </TouchableOpacity>
            ))
          )}
        </View>
      </ScrollView>

      {/* Auto-refresh countdown badge */}
      {isEnabled && (
        <View style={styles.countdownBadge}>
          <View style={styles.countdownDot} />
          <Text style={styles.countdownText}>{secondsUntilNextCheck}s</Text>
        </View>
      )}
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
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    paddingTop: 60,
    backgroundColor: '#e27730',
  },
  settingsButton: {
    padding: 8,
  },
  settingsIcon: {
    width: 24,
    height: 24,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  settingsIconDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#fff',
  },
  logoContainer: {
    width: 40,
    alignItems: 'flex-start',
  },
  sullieLogo: {
    width: 36,
    height: 36,
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  siteName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  siteUrl: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 2,
  },
  content: {
    flex: 1,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 12,
    marginTop: 8,
  },
  statCard: {
    width: (width - 48) / 2,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    margin: 6,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statCardPrimary: {
    backgroundColor: '#fff',
  },
  statNumber: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#333',
  },
  statNumberUnread: {
    color: '#e27730',
  },
  statNumberStarred: {
    color: '#ffc107',
  },
  statLabel: {
    fontSize: 14,
    color: '#888',
    marginTop: 4,
  },
  chartCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    margin: 16,
    marginTop: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  chartTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 16,
  },
  chart: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 120,
  },
  chartBar: {
    flex: 1,
    alignItems: 'center',
  },
  barContainer: {
    height: 80,
    width: 24,
    backgroundColor: '#f0f0f0',
    borderRadius: 4,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  bar: {
    width: '100%',
    backgroundColor: '#e27730',
    borderRadius: 4,
  },
  barLabel: {
    fontSize: 10,
    color: '#888',
    marginTop: 4,
  },
  barCount: {
    fontSize: 12,
    fontWeight: '600',
    color: '#333',
  },
  formsCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    margin: 16,
    marginTop: 0,
    marginBottom: 32,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  formsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  formRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  formRowLast: {
    borderBottomWidth: 0,
  },
  formName: {
    flex: 1,
    fontSize: 14,
    color: '#333',
  },
  formStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  formStat: {
    fontSize: 12,
    color: '#888',
  },
  unreadBadge: {
    backgroundColor: '#e27730',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginLeft: 8,
  },
  unreadBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '600',
  },
  arrow: {
    color: '#ccc',
    fontSize: 16,
    marginLeft: 8,
  },
  emptyText: {
    color: '#888',
    textAlign: 'center',
    padding: 20,
  },
  countdownBadge: {
    position: 'absolute',
    bottom: 24,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  countdownDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#4CAF50',
    marginRight: 6,
  },
  countdownText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
});
