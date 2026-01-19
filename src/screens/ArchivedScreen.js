import React from 'react';
import { StyleSheet, Text, View, Pressable, FlatList, Alert } from 'react-native';
import { useSubjects } from '../store/subjectsStore';
import { useTheme } from '../store/themeStore';

export default function ArchivedScreen({ navigation }) {
  const { theme } = useTheme();
  const { subjects, unarchiveSubject, deleteSubjectPermanently } = useSubjects();
  
  const archivedSubjects = subjects.filter(s => s.archived);

  const handleRestore = (subject) => {
    Alert.alert(
      'Restore Subject',
      `Restore "${subject.name}" to active subjects?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Restore', onPress: () => unarchiveSubject(subject.id) },
      ]
    );
  };

  const handleDelete = (subject) => {
    Alert.alert(
      'Delete Permanently',
      `This will permanently delete "${subject.name}" and all its data. This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete Forever', 
          style: 'destructive',
          onPress: () => deleteSubjectPermanently(subject.id)
        },
      ]
    );
  };

  const renderItem = ({ item }) => (
    <View style={[styles.card, { backgroundColor: theme.card }]}>
      <View style={styles.cardHeader}>
        <View style={[styles.iconCircle, { backgroundColor: theme.textMuted }]}>
          <Text style={styles.iconText}>{item.name.charAt(0).toUpperCase()}</Text>
        </View>
        <View style={styles.info}>
          <Text style={[styles.name, { color: theme.text }]}>{item.name}</Text>
          <Text style={[styles.subtext, { color: theme.textMuted }]}>
            {item.sessions?.length || 0} sessions • {item.creditHours || 3} credits
          </Text>
        </View>
      </View>
      <View style={styles.actions}>
        <Pressable 
          style={[styles.actionButton, { backgroundColor: theme.successBg }]}
          onPress={() => handleRestore(item)}
        >
          <Text style={[styles.actionText, { color: theme.success }]}>↩️ Restore</Text>
        </Pressable>
        <Pressable 
          style={[styles.actionButton, { backgroundColor: theme.dangerBg }]}
          onPress={() => handleDelete(item)}
        >
          <Text style={[styles.actionText, { color: theme.danger }]}>🗑️ Delete</Text>
        </Pressable>
      </View>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      <View style={[styles.header, { backgroundColor: theme.card }]}>
        <Pressable style={styles.backButton} onPress={() => navigation.goBack()}>
          <Text style={[styles.backText, { color: theme.primary }]}>← Back</Text>
        </Pressable>
        <Text style={[styles.title, { color: theme.text }]}>Archived Subjects</Text>
        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
          {archivedSubjects.length} subject{archivedSubjects.length !== 1 ? 's' : ''} archived
        </Text>
      </View>

      {archivedSubjects.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyEmoji}>🗄️</Text>
          <Text style={[styles.emptyTitle, { color: theme.text }]}>No archived subjects</Text>
          <Text style={[styles.emptySubtext, { color: theme.textMuted }]}>
            Deleted subjects will appear here
          </Text>
        </View>
      ) : (
        <FlatList
          data={archivedSubjects}
          keyExtractor={item => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 20,
  },
  backButton: {
    marginBottom: 12,
  },
  backText: {
    fontSize: 16,
    fontWeight: '500',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 14,
    marginTop: 4,
  },
  list: {
    padding: 20,
  },
  card: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  iconText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  info: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
  },
  subtext: {
    fontSize: 13,
    marginTop: 2,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  actionText: {
    fontWeight: '600',
    fontSize: 14,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyEmoji: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  emptySubtext: {
    fontSize: 14,
    marginTop: 4,
  },
});
