import React, { useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, TextInput, View, Switch, ScrollView } from 'react-native';
import { useSubjects } from '../store/subjectsStore';
import { computeSubjectMetrics, computeLabMetrics } from '../logic/attendanceLogic';
import SubjectCard from '../components/SubjectCard';

export default function SubjectsListScreen({ navigation }) {
  const { subjects, addSubject } = useSubjects();
  const [modalVisible, setModalVisible] = useState(false);
  const [name, setName] = useState('');
  const [creditHours, setCreditHours] = useState('3');
  const [minPercent, setMinPercent] = useState('75');
  const [hasLab, setHasLab] = useState(false);
  const [labCredits, setLabCredits] = useState('1');
  const [maxLabMisses, setMaxLabMisses] = useState('3');

  const activeSubjects = useMemo(() => subjects.filter(s => !s.archived), [subjects]);

  const totalClasses = (parseInt(creditHours, 10) || 3) * 14;

  const handleAdd = () => {
    if (!name.trim()) return;
    const subject = {
      id: `${Date.now()}`,
      name: name.trim(),
      creditHours: parseInt(creditHours, 10) || 3,
      plannedTotalClasses: totalClasses,
      minPercent: parseInt(minPercent, 10) || 75,
      hasLab,
      labCredits: hasLab ? (parseInt(labCredits, 10) || 1) : 0,
      maxLabMisses: hasLab ? (parseInt(maxLabMisses, 10) || 3) : 0,
      sessions: [],
      labSessions: [],
      createdAt: new Date().toISOString(),
      archived: false,
    };
    addSubject(subject);
    setName('');
    setCreditHours('3');
    setMinPercent('75');
    setHasLab(false);
    setLabCredits('1');
    setMaxLabMisses('3');
    setModalVisible(false);
  };

  const renderItem = ({ item }) => {
    const metrics = computeSubjectMetrics(item);
    const labMetrics = computeLabMetrics(item);
    return (
      <SubjectCard
        subject={item}
        metrics={metrics}
        labMetrics={labMetrics}
        onPress={() => navigation.navigate('SubjectDetail', { subjectId: item.id })}
      />
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.greeting}>📚 Attendance</Text>
        <Text style={styles.title}>Your Subjects</Text>
      </View>

      <FlatList
        contentContainerStyle={styles.list}
        data={activeSubjects}
        keyExtractor={item => item.id}
        renderItem={renderItem}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyEmoji}>📝</Text>
            <Text style={styles.emptyText}>No subjects yet</Text>
            <Text style={styles.emptySubtext}>Add your first subject to get started</Text>
          </View>
        }
      />

      <Pressable style={styles.fab} onPress={() => setModalVisible(true)}>
        <Text style={styles.fabText}>+</Text>
      </Pressable>

      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <ScrollView style={styles.modalScroll} contentContainerStyle={styles.modalContent}>
            <Text style={styles.modalTitle}>Add Subject</Text>
            
            <Text style={styles.inputLabel}>Subject Name</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., Data Structures"
              placeholderTextColor="#94a3b8"
              value={name}
              onChangeText={setName}
            />
            
            <View style={styles.row}>
              <View style={styles.halfInput}>
                <Text style={styles.inputLabel}>Credit Hours</Text>
                <TextInput
                  style={styles.input}
                  placeholder="3"
                  placeholderTextColor="#94a3b8"
                  keyboardType="number-pad"
                  value={creditHours}
                  onChangeText={setCreditHours}
                />
              </View>
              <View style={styles.halfInput}>
                <Text style={styles.inputLabel}>Required %</Text>
                <TextInput
                  style={styles.input}
                  placeholder="75"
                  placeholderTextColor="#94a3b8"
                  keyboardType="number-pad"
                  value={minPercent}
                  onChangeText={setMinPercent}
                />
              </View>
            </View>

            <View style={styles.infoBox}>
              <Text style={styles.infoText}>📅 Total Classes: {totalClasses} ({creditHours || 3} credits × 14 weeks)</Text>
            </View>

            <View style={styles.switchRow}>
              <View>
                <Text style={styles.switchLabel}>Has Lab Component?</Text>
                <Text style={styles.switchSubtext}>Labs have 13 sessions total</Text>
              </View>
              <Switch
                value={hasLab}
                onValueChange={setHasLab}
                trackColor={{ false: '#e2e8f0', true: '#c7d2fe' }}
                thumbColor={hasLab ? '#6366f1' : '#94a3b8'}
              />
            </View>

            {hasLab && (
              <View style={styles.labSection}>
                <View style={styles.row}>
                  <View style={styles.halfInput}>
                    <Text style={styles.inputLabel}>Lab Credits</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="1"
                      placeholderTextColor="#94a3b8"
                      keyboardType="number-pad"
                      value={labCredits}
                      onChangeText={setLabCredits}
                    />
                  </View>
                  <View style={styles.halfInput}>
                    <Text style={styles.inputLabel}>Max Lab Misses</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="3"
                      placeholderTextColor="#94a3b8"
                      keyboardType="number-pad"
                      value={maxLabMisses}
                      onChangeText={setMaxLabMisses}
                    />
                  </View>
                </View>
              </View>
            )}

            <View style={styles.modalButtons}>
              <Pressable style={styles.cancelButton} onPress={() => setModalVisible(false)}>
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </Pressable>
              <Pressable style={styles.confirmButton} onPress={handleAdd}>
                <Text style={styles.confirmButtonText}>Add Subject</Text>
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
  },
  greeting: {
    fontSize: 14,
    color: '#64748b',
    marginBottom: 4,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#1e293b',
  },
  list: {
    padding: 20,
    paddingTop: 0,
    paddingBottom: 100,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingTop: 60,
  },
  emptyEmoji: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1e293b',
  },
  emptySubtext: {
    fontSize: 14,
    color: '#64748b',
    marginTop: 4,
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 30,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#6366f1',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#6366f1',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  fabText: {
    color: '#fff',
    fontSize: 28,
    fontWeight: '400',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalScroll: {
    maxHeight: '90%',
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  modalContent: {
    padding: 24,
    paddingBottom: 40,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 20,
    textAlign: 'center',
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#475569',
    marginBottom: 8,
    marginTop: 12,
  },
  input: {
    backgroundColor: '#f1f5f9',
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    color: '#1e293b',
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  halfInput: {
    flex: 1,
  },
  infoBox: {
    backgroundColor: '#f0f9ff',
    borderRadius: 12,
    padding: 12,
    marginTop: 12,
  },
  infoText: {
    color: '#0369a1',
    fontSize: 14,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 20,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
  },
  switchLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1e293b',
  },
  switchSubtext: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  labSection: {
    backgroundColor: '#faf5ff',
    borderRadius: 16,
    padding: 16,
    marginTop: 12,
  },
  modalButtons: {
    flexDirection: 'row',
    marginTop: 24,
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#64748b',
    fontWeight: '600',
  },
  confirmButton: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#6366f1',
    alignItems: 'center',
  },
  confirmButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
});
