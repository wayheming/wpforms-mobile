import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Linking,
  TextInput,
  Modal,
  KeyboardAvoidingView,
  Platform,
  Share,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { useSites } from '../context/SitesContext';
import { useTheme } from '../context/ThemeContext';
import { EntrySummary, EntryDetail, EntryField } from '../types';

interface Props {
  entrySummary: EntrySummary;
  onBack: () => void;
}

export function EntryDetailScreen({ entrySummary, onBack }: Props) {
  const { api } = useSites();
  const { colors, isDark } = useTheme();
  const [entry, setEntry] = useState<EntryDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showReplyModal, setShowReplyModal] = useState(false);
  const [replySubject, setReplySubject] = useState('');
  const [replyMessage, setReplyMessage] = useState('');
  const [isSending, setIsSending] = useState(false);

  useEffect(() => {
    loadEntry();
  }, []);

  const loadEntry = async () => {
    if (!api) return;

    try {
      const response = await api.getEntry(entrySummary.id);
      setEntry(response);

      // Pre-fill reply subject
      const nameField = response.fields.find(f => f.type === 'name');
      setReplySubject(`Re: Form submission from ${nameField?.value || 'visitor'}`);
    } catch (error) {
      Alert.alert('Error', 'Failed to load entry details');
    } finally {
      setIsLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString.replace(' ', 'T'));
    return date.toLocaleString();
  };

  const handleLinkPress = (url: string) => {
    Linking.openURL(url).catch(() => {
      Alert.alert('Error', 'Could not open link');
    });
  };

  const handleEmailPress = (email: string) => {
    Linking.openURL(`mailto:${email}`).catch(() => {
      Alert.alert('Error', 'Could not open email app');
    });
  };

  const copyToClipboard = async (text: string, fieldName: string) => {
    await Clipboard.setStringAsync(text);
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert('Copied!', `${fieldName} copied to clipboard`);
  };

  const shareEntry = async () => {
    if (!entry) return;

    const fieldsText = entry.fields
      .filter(f => f.value)
      .map(f => `${f.name}: ${f.value}`)
      .join('\n');

    const shareText = `Form Entry #${entry.id}\n` +
      `Submitted: ${formatDate(entry.date)}\n\n` +
      `${fieldsText}`;

    try {
      await Share.share({
        message: shareText,
        title: `Entry #${entry.id}`,
      });
    } catch (error) {
      Alert.alert('Error', 'Could not share entry');
    }
  };

  const getEmailFromEntry = (): string | null => {
    if (!entry) return null;
    const emailField = entry.fields.find(f => f.type === 'email');
    return emailField?.value || null;
  };

  const handleQuickReply = () => {
    const email = getEmailFromEntry();
    if (!email) {
      Alert.alert('No Email', 'This entry does not have an email address.');
      return;
    }
    setShowReplyModal(true);
  };

  const sendReply = async () => {
    const email = getEmailFromEntry();
    if (!email || !replyMessage.trim()) return;

    setIsSending(true);

    try {
      // Open email client with pre-filled content
      const subject = encodeURIComponent(replySubject);
      const body = encodeURIComponent(replyMessage);
      const mailtoUrl = `mailto:${email}?subject=${subject}&body=${body}`;

      await Linking.openURL(mailtoUrl);
      setShowReplyModal(false);
      setReplyMessage('');
    } catch (error) {
      Alert.alert('Error', 'Could not open email app');
    } finally {
      setIsSending(false);
    }
  };

  const renderFieldValue = (field: EntryField) => {
    const { type, value, name } = field;

    if (!value) {
      return <Text style={[styles.fieldValueEmpty, { color: isDark ? '#666' : '#ccc' }]}>No value</Text>;
    }

    const copyButton = (
      <TouchableOpacity
        style={[styles.copyButton, { backgroundColor: isDark ? '#444' : '#f0f0f0' }]}
        onPress={() => copyToClipboard(value, name)}
      >
        <Text style={[styles.copyButtonText, { color: colors.textSecondary }]}>Copy</Text>
      </TouchableOpacity>
    );

    switch (type) {
      case 'email':
        return (
          <View style={styles.fieldValueRow}>
            <TouchableOpacity style={styles.fieldValueFlex} onPress={() => handleEmailPress(value)}>
              <Text style={[styles.fieldValue, styles.fieldValueLink, { color: colors.primary }]}>{value}</Text>
            </TouchableOpacity>
            {copyButton}
          </View>
        );
      case 'url':
        return (
          <View style={styles.fieldValueRow}>
            <TouchableOpacity style={styles.fieldValueFlex} onPress={() => handleLinkPress(value)}>
              <Text style={[styles.fieldValue, styles.fieldValueLink, { color: colors.primary }]}>{value}</Text>
            </TouchableOpacity>
            {copyButton}
          </View>
        );
      case 'textarea':
        return (
          <View>
            <Text style={[styles.fieldValueMultiline, { color: colors.text }]}>{value}</Text>
            <TouchableOpacity
              style={[styles.copyButtonInline, { backgroundColor: isDark ? '#444' : '#f0f0f0' }]}
              onPress={() => copyToClipboard(value, name)}
            >
              <Text style={[styles.copyButtonText, { color: colors.textSecondary }]}>Copy</Text>
            </TouchableOpacity>
          </View>
        );
      default:
        return (
          <View style={styles.fieldValueRow}>
            <Text style={[styles.fieldValue, styles.fieldValueFlex, { color: colors.text }]}>{value}</Text>
            {copyButton}
          </View>
        );
    }
  };

  if (isLoading) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!entry) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.text }}>Entry not found</Text>
      </View>
    );
  }

  const hasEmail = !!getEmailFromEntry();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={onBack} style={styles.backButton}>
          <Text style={[styles.backText, { color: colors.primary }]}>← Back</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Entry #{entry.id}</Text>
        <View style={styles.headerRight}>
          {entry.starred && <Text style={styles.starIcon}>★</Text>}
          <TouchableOpacity onPress={shareEntry} style={styles.shareButton}>
            <Text style={[styles.shareButtonText, { color: colors.primary }]}>Share</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView style={styles.content}>
        <View style={[styles.metaCard, { backgroundColor: colors.card }]}>
          <View style={[styles.metaRow, { borderBottomColor: colors.border }]}>
            <Text style={[styles.metaLabel, { color: colors.textSecondary }]}>Submitted</Text>
            <Text style={[styles.metaValue, { color: colors.text }]}>{formatDate(entry.date)}</Text>
          </View>
          {entry.modified !== entry.date && (
            <View style={[styles.metaRow, { borderBottomColor: colors.border }]}>
              <Text style={[styles.metaLabel, { color: colors.textSecondary }]}>Modified</Text>
              <Text style={[styles.metaValue, { color: colors.text }]}>{formatDate(entry.modified)}</Text>
            </View>
          )}
          <View style={[styles.metaRow, { borderBottomColor: colors.border }]}>
            <Text style={[styles.metaLabel, { color: colors.textSecondary }]}>IP Address</Text>
            <Text style={[styles.metaValue, { color: colors.text }]}>{entry.ip_address}</Text>
          </View>
          <View style={[styles.metaRow, { borderBottomColor: colors.border }]}>
            <Text style={[styles.metaLabel, { color: colors.textSecondary }]}>Status</Text>
            <Text style={[styles.metaValue, { color: colors.text }]}>
              {entry.viewed ? 'Read' : 'Unread'}
            </Text>
          </View>
        </View>

        <View style={[styles.fieldsCard, { backgroundColor: colors.card }]}>
          <Text style={[styles.fieldsTitle, { color: colors.text }]}>Form Fields</Text>
          {entry.fields.map((field, index) => (
            <View key={index} style={[styles.fieldItem, { borderBottomColor: colors.border }]}>
              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>{field.name}</Text>
              {renderFieldValue(field)}
            </View>
          ))}
        </View>

        {/* Quick Actions */}
        <View style={[styles.actionsCard, { backgroundColor: colors.card }]}>
          <Text style={[styles.actionsTitle, { color: colors.text }]}>Quick Actions</Text>
          <TouchableOpacity
            style={[styles.actionButton, !hasEmail && styles.actionButtonDisabled]}
            onPress={handleQuickReply}
            disabled={!hasEmail}
          >
            <Text style={styles.actionButtonText}>
              Quick Reply
            </Text>
          </TouchableOpacity>
          {hasEmail && (
            <TouchableOpacity
              style={[styles.actionButtonSecondary, { backgroundColor: isDark ? '#333' : '#f5f5f5' }]}
              onPress={() => handleEmailPress(getEmailFromEntry()!)}
            >
              <Text style={[styles.actionButtonSecondaryText, { color: colors.text }]}>
                Open in Mail App
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>

      {/* Reply Modal */}
      <Modal
        visible={showReplyModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowReplyModal(false)}
      >
        <KeyboardAvoidingView
          style={[styles.modalContainer, { backgroundColor: colors.card }]}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
            <TouchableOpacity onPress={() => setShowReplyModal(false)}>
              <Text style={[styles.modalCancel, { color: colors.textSecondary }]}>Cancel</Text>
            </TouchableOpacity>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Quick Reply</Text>
            <TouchableOpacity
              onPress={sendReply}
              disabled={isSending || !replyMessage.trim()}
            >
              <Text
                style={[
                  styles.modalSend,
                  { color: colors.primary },
                  (!replyMessage.trim() || isSending) && styles.modalSendDisabled,
                ]}
              >
                {isSending ? 'Opening...' : 'Send'}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.modalContent}>
            <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>To</Text>
            <Text style={[styles.modalRecipient, { color: colors.text, borderBottomColor: colors.border }]}>{getEmailFromEntry()}</Text>

            <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>Subject</Text>
            <TextInput
              style={[styles.modalInput, { backgroundColor: colors.inputBackground, color: colors.text, borderColor: colors.border }]}
              value={replySubject}
              onChangeText={setReplySubject}
              placeholder="Subject"
              placeholderTextColor={colors.textSecondary}
            />

            <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>Message</Text>
            <TextInput
              style={[styles.modalInput, styles.modalTextarea, { backgroundColor: colors.inputBackground, color: colors.text, borderColor: colors.border }]}
              value={replyMessage}
              onChangeText={setReplyMessage}
              placeholder="Write your reply..."
              placeholderTextColor={colors.textSecondary}
              multiline
              numberOfLines={8}
              textAlignVertical="top"
            />

            <Text style={[styles.modalHint, { color: colors.textSecondary }]}>
              This will open your default email app with the message pre-filled.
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
  headerTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
  },
  headerRight: {
    width: 80,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  starIcon: {
    color: '#ffc107',
    fontSize: 20,
    marginRight: 8,
  },
  shareButton: {
    padding: 4,
  },
  shareButtonText: {
    color: '#e27730',
    fontSize: 14,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  metaCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  metaLabel: {
    fontSize: 14,
    color: '#888',
  },
  metaValue: {
    fontSize: 14,
    color: '#333',
  },
  fieldsCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  fieldsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 16,
  },
  fieldItem: {
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#888',
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  fieldValue: {
    fontSize: 16,
    color: '#333',
  },
  fieldValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  fieldValueFlex: {
    flex: 1,
  },
  fieldValueLink: {
    color: '#e27730',
    textDecorationLine: 'underline',
  },
  fieldValueMultiline: {
    fontSize: 16,
    color: '#333',
    lineHeight: 24,
  },
  fieldValueEmpty: {
    fontSize: 16,
    color: '#ccc',
    fontStyle: 'italic',
  },
  copyButton: {
    backgroundColor: '#f0f0f0',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 4,
    marginLeft: 8,
  },
  copyButtonInline: {
    backgroundColor: '#f0f0f0',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 4,
    alignSelf: 'flex-start',
    marginTop: 8,
  },
  copyButtonText: {
    fontSize: 12,
    color: '#666',
    fontWeight: '600',
  },
  actionsCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 32,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  actionsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 16,
  },
  actionButton: {
    backgroundColor: '#e27730',
    borderRadius: 8,
    padding: 14,
    alignItems: 'center',
    marginBottom: 8,
  },
  actionButtonDisabled: {
    backgroundColor: '#ccc',
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  actionButtonSecondary: {
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    padding: 14,
    alignItems: 'center',
  },
  actionButtonSecondaryText: {
    color: '#333',
    fontSize: 16,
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
  modalSend: {
    color: '#e27730',
    fontSize: 16,
    fontWeight: '600',
  },
  modalSendDisabled: {
    color: '#ccc',
  },
  modalContent: {
    flex: 1,
    padding: 16,
  },
  modalLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#888',
    marginBottom: 4,
    marginTop: 12,
    textTransform: 'uppercase',
  },
  modalRecipient: {
    fontSize: 16,
    color: '#333',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  modalInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#fafafa',
  },
  modalTextarea: {
    height: 200,
    textAlignVertical: 'top',
  },
  modalHint: {
    fontSize: 12,
    color: '#888',
    marginTop: 12,
    textAlign: 'center',
  },
});
