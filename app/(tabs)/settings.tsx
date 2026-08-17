import { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, Alert, TextInput as RNTextInput } from 'react-native';
import { Text, Switch, Divider, Button, TextInput, Dialog, Portal } from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';
import { storage } from '../../services/storage';
import { syncService } from '../../services/sync';
import { api } from '../../services/api';
import { apiConfig } from '../../services/apiConfig';
import { events } from '../../services/events';
import { useThemeColors } from '../../context/ThemeContext';
import { Spacing, BorderRadius } from '../../constants/theme';

export default function SettingsScreen() {
  const { colors, isDark, toggleTheme } = useThemeColors();
  const [autoSync, setAutoSync] = useState(true);
  const [apiUrl, setApiUrl] = useState('');
  const [showUrlDialog, setShowUrlDialog] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [importing, setImporting] = useState(false);
  const [testing, setTesting] = useState(false);
  const [previewData, setPreviewData] = useState<any>(null);
  const [showPreview, setShowPreview] = useState(false);

  useEffect(() => {
    apiConfig.getUrl().then(setApiUrl);
  }, []);

  const handleTestConnection = async () => {
    if (!apiUrl) {
      Alert.alert('No URL', 'Please configure your Google Apps Script URL first.');
      return;
    }
    setTesting(true);
    try {
      const online = await syncService.isOnline();
      if (online) {
        const data = await api.preview();
        Alert.alert(
          'Connected!',
          `Sheet: "${data.sheetName}"\nTotal rows: ${data.totalRows}\nFirst rows: ${data.sample.filter((r: any) => r.date || r.salary || r.expenses || r.amount).length} non-empty`
        );
      } else {
        Alert.alert('Connection Failed', 'Could not reach the API. Check your URL.');
      }
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Connection failed');
    } finally {
      setTesting(false);
    }
  };

  const handlePreviewData = async () => {
    if (!apiUrl) {
      Alert.alert('No URL', 'Please configure your Google Apps Script URL first.');
      return;
    }
    setTesting(true);
    try {
      const data = await api.preview();
      setPreviewData(data);
      setShowPreview(true);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Could not fetch preview');
    } finally {
      setTesting(false);
    }
  };

  const handleClearData = () => {
    Alert.alert(
      'Clear All Data',
      'This will permanently delete all your transactions. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete All',
          style: 'destructive',
          onPress: async () => {
            await storage.saveTransactions([]);
            events.emit();
            Alert.alert('Done', 'All data has been cleared.');
          },
        },
      ]
    );
  };

  const handleSyncNow = async () => {
    const online = await syncService.isOnline();
    if (!online) {
      Alert.alert('Offline', 'Connect to the internet or configure your Google Sheets URL first.');
      return;
    }
    const result = await syncService.syncAll();
    events.emit();
    Alert.alert('Sync Complete', `${result.synced} synced, ${result.failed} failed`);
  };

  const handleSaveUrl = async () => {
    const trimmed = urlInput.trim();
    if (!trimmed) {
      await apiConfig.clearUrl();
      setApiUrl('');
    } else {
      await apiConfig.setUrl(trimmed);
      setApiUrl(trimmed);
    }
    setShowUrlDialog(false);
  };

  const handleImportFromSheet = async () => {
    if (!apiUrl) {
      Alert.alert('No URL Configured', 'Please enter your Google Apps Script URL first.');
      return;
    }

    setImporting(true);
    try {
      const result = await api.importAllFromSheet();
      if (result.success && result.count > 0) {
        // Fetch raw transactions from API
        const transactions = await api.fetchTransactions();
        const imported = await storage.importTransactions(transactions);
        events.emit();
        Alert.alert(
          'Import Complete',
          `${imported} new transactions imported from your Google Sheet.\n${result.count} total found in sheet.`
        );
      } else {
        Alert.alert('No Data', 'No transactions found in the sheet.');
      }
    } catch (error: any) {
      Alert.alert('Import Failed', error?.message || 'Could not connect to the Google Sheets API.');
    } finally {
      setImporting(false);
    }
  };

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
      <View style={[styles.header, { backgroundColor: colors.headerBg }]}>
        <Text style={[styles.title, { color: colors.text }]}>Settings</Text>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>Appearance</Text>
        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          <View style={styles.settingRow}>
            <View style={styles.settingLeft}>
              <Ionicons name={isDark ? 'moon-outline' : 'sunny-outline'} size={20} color={colors.primary} />
              <Text style={[styles.settingLabel, { color: colors.text }]}>Dark Mode</Text>
            </View>
            <Switch value={isDark} onValueChange={toggleTheme} color={colors.primary} />
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>Google Sheets Sync</Text>
        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          <View style={styles.settingRow}>
            <View style={styles.settingLeft}>
              <Ionicons name="link-outline" size={20} color={colors.primary} />
              <Text style={[styles.settingLabel, { color: colors.text }]}>API URL</Text>
            </View>
            <Text style={[styles.settingValue, { color: apiUrl ? colors.success : colors.textLight }]}>
              {apiUrl ? 'Configured' : 'Not set'}
            </Text>
          </View>
          <Divider style={[styles.divider, { backgroundColor: colors.border }]} />
          <View style={styles.settingRow}>
            <View style={styles.settingLeft}>
              <Ionicons name="cloud-download-outline" size={20} color={colors.primary} />
              <Text style={[styles.settingLabel, { color: colors.text }]}>Import old data</Text>
            </View>
          </View>
          <View style={styles.buttonRow}>
            <Button
              mode="outlined"
              onPress={() => {
                setUrlInput(apiUrl);
                setShowUrlDialog(true);
              }}
              style={styles.smallBtn}
              textColor={colors.primary}
              icon="pencil-outline"
            >
              Set URL
            </Button>
            <Button
              mode="outlined"
              onPress={handleTestConnection}
              style={styles.smallBtn}
              textColor={colors.success}
              icon="pulse-outline"
              loading={testing}
              disabled={testing || !apiUrl}
            >
              Test
            </Button>
          </View>
          <View style={styles.buttonRow}>
            <Button
              mode="outlined"
              onPress={handlePreviewData}
              style={styles.smallBtn}
              textColor={colors.secondary}
              icon="eye-outline"
              loading={testing}
              disabled={testing || !apiUrl}
            >
              Preview Data
            </Button>
            <Button
              mode="contained"
              onPress={handleImportFromSheet}
              style={styles.smallBtn}
              buttonColor={colors.primary}
              icon="cloud-download-outline"
              loading={importing}
              disabled={importing || !apiUrl}
            >
              {importing ? 'Importing...' : 'Import Now'}
            </Button>
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>Preferences</Text>
        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          <View style={styles.settingRow}>
            <View style={styles.settingLeft}>
              <Ionicons name="sync-outline" size={20} color={colors.primary} />
              <Text style={[styles.settingLabel, { color: colors.text }]}>Auto Sync</Text>
            </View>
            <Switch value={autoSync} onValueChange={setAutoSync} color={colors.primary} />
          </View>
          <Divider style={[styles.divider, { backgroundColor: colors.border }]} />
          <View style={styles.settingRow}>
            <View style={styles.settingLeft}>
              <Ionicons name="cash-outline" size={20} color={colors.primary} />
              <Text style={[styles.settingLabel, { color: colors.text }]}>Currency</Text>
            </View>
              <Text style={[styles.settingValue, { color: colors.textSecondary }]}>INR (₹)</Text>
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>Sync</Text>
        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          <Button
            mode="contained"
            onPress={handleSyncNow}
            style={styles.button}
            buttonColor={colors.primary}
            icon="sync"
          >
            Sync Now
          </Button>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>About</Text>
        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          <View style={styles.settingRow}>
            <View style={styles.settingLeft}>
              <Ionicons name="information-circle-outline" size={20} color={colors.primary} />
              <Text style={[styles.settingLabel, { color: colors.text }]}>Version</Text>
            </View>
            <Text style={[styles.settingValue, { color: colors.textSecondary }]}>1.0.0</Text>
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <Button
          mode="contained"
          onPress={handleClearData}
          style={styles.dangerButton}
          buttonColor={colors.expense}
          icon="trash-outline"
        >
          Clear All Data
        </Button>
      </View>

      <View style={{ height: 40 }} />

      <Portal>
        <Dialog visible={showUrlDialog} onDismiss={() => setShowUrlDialog(false)}
          style={{ backgroundColor: colors.surface }}>
          <Dialog.Title style={{ color: colors.text }}>Google Apps Script URL</Dialog.Title>
          <Dialog.Content>
            <Text style={[styles.dialogText, { color: colors.textSecondary }]}>
              Paste the URL from your deployed Google Apps Script web app.
            </Text>
            <TextInput
              value={urlInput}
              onChangeText={setUrlInput}
              placeholder="https://script.google.com/macros/s/..."
              style={[styles.urlInput, { backgroundColor: colors.background, color: colors.text }]}
              underlineColor="transparent"
              activeUnderlineColor={colors.primary}
              placeholderTextColor={colors.textLight}
              autoCapitalize="none"
              autoCorrect={false}
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setShowUrlDialog(false)} textColor={colors.textSecondary}>Cancel</Button>
            <Button onPress={handleSaveUrl} textColor={colors.primary}>Save</Button>
          </Dialog.Actions>
        </Dialog>

        <Dialog visible={showPreview} onDismiss={() => setShowPreview(false)}
          style={{ backgroundColor: colors.surface }} dismissable>
          <Dialog.Title style={{ color: colors.text }}>Data Preview</Dialog.Title>
          <Dialog.Content>
            {previewData && (
              <ScrollView style={{ maxHeight: 400 }}>
                <Text style={[styles.dialogText, { color: colors.textSecondary }]}>
                  Sheet: {previewData.sheetName}  |  Total rows: {previewData.totalRows}
                </Text>
                {previewData.sample.filter((r: any) => r.date || r.salary || r.expenses || r.amount).map((row: any, idx: number) => (
                  <View key={idx} style={[styles.previewRow, idx % 2 === 0 && { backgroundColor: colors.border + '30' }]}>
                    <Text style={[styles.previewText, { color: colors.text }]}>
                      {row.date || '—'} | {row.salary || '—'} | {row.expenses?.substring(0, 25) || '—'} | {row.amount || '—'}
                    </Text>
                  </View>
                ))}
              </ScrollView>
            )}
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setShowPreview(false)} textColor={colors.primary}>Close</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingBottom: Spacing.xxl },
  header: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.md, paddingBottom: Spacing.md },
  title: { fontSize: 24, fontWeight: '700' },
  section: { marginTop: Spacing.lg, paddingHorizontal: Spacing.md },
  sectionTitle: {
    fontSize: 14, fontWeight: '600', textTransform: 'uppercase',
    letterSpacing: 1, marginBottom: Spacing.sm, paddingLeft: Spacing.xs,
  },
  card: { borderRadius: BorderRadius.lg, padding: Spacing.md, elevation: 1 },
  settingRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', paddingVertical: Spacing.sm,
  },
  settingLeft: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  settingLabel: { fontSize: 15 },
  settingValue: { fontSize: 14 },
  divider: { marginVertical: Spacing.xs },
  button: { borderRadius: BorderRadius.md },
  buttonRow: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.sm },
  smallBtn: { flex: 1, borderRadius: BorderRadius.md },
  dangerButton: { borderRadius: BorderRadius.md, marginTop: Spacing.sm },
  dialogText: { fontSize: 14, marginBottom: Spacing.md },
  urlInput: { fontSize: 14, borderRadius: BorderRadius.sm, paddingHorizontal: Spacing.sm },
  previewRow: { paddingVertical: 6, paddingHorizontal: Spacing.sm, borderRadius: 4, marginBottom: 2 },
  previewText: { fontSize: 11, fontFamily: 'monospace' },
});
