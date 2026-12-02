import React, { useState } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { RADIUS, TYPOGRAPHY, useTheme } from '../theme/theme';
import { useKoneva } from '../context/KonevaStore';

const DAYS = ['LUN 24', 'MAR 25', 'MER 26', 'JEU 27', 'VEN 28', 'SAM 29'];

export const AgendaScreen: React.FC<{ onJoinCall: (name: string, initials: string) => void }> = ({ onJoinCall }) => {
  const { colors } = useTheme();
  const { appointments, tasks, createAppointment, confirmAppointment, addTask, toggleTask } = useKoneva();

  const [selectedDay, setSelectedDay] = useState('MER 26');
  const [subTab, setSubTab] = useState<'rdv' | 'tasks'>('rdv');
  const [showModal, setShowModal] = useState(false);
  const [title, setTitle] = useState('');
  const [slot, setSlot] = useState('15:00 - 15:45');

  const dayRdvs = appointments.filter((a) => a.day === selectedDay);
  const dayTasks = tasks.filter((t) => t.day === selectedDay);

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      <View style={styles.header}>
        <View style={styles.brandRow}>
          <Image source={require('../../assets/images/koneva-logo.png')} style={styles.logo} resizeMode="contain" />
          <Text style={[TYPOGRAPHY.h2, { color: colors.text }]}>Agenda</Text>
        </View>
        <Pressable onPress={() => setShowModal(true)} style={[styles.addBtn, { backgroundColor: colors.primary }]}>
          <Ionicons name="add" size={18} color="#FFF" />
          <Text style={{ color: '#FFF', fontWeight: '700', fontSize: 14 }}>Planifier</Text>
        </Pressable>
      </View>

      {/* Week Strip */}
      <View style={styles.weekRow}>
        {DAYS.map((d) => {
          const [dow, num] = d.split(' ');
          const active = selectedDay === d;
          return (
            <Pressable
              key={d}
              onPress={() => setSelectedDay(d)}
              style={[styles.dayCard, { backgroundColor: active ? colors.primary : colors.card, borderColor: active ? colors.primary : colors.border }]}
            >
              <Text style={{ fontSize: 11, color: active ? '#FFF' : colors.textMuted, fontWeight: '600' }}>{dow}</Text>
              <Text style={{ fontSize: 16, color: active ? '#FFF' : colors.text, fontWeight: '800', marginTop: 2 }}>{num}</Text>
            </Pressable>
          );
        })}
      </View>

      {/* Sub-tabs */}
      <View style={styles.subTabs}>
        <Pressable onPress={() => setSubTab('rdv')} style={[styles.subBtn, { backgroundColor: subTab === 'rdv' ? colors.primary : colors.card, borderColor: colors.border }]}>
          <Text style={{ color: subTab === 'rdv' ? '#FFF' : colors.textMuted, fontWeight: '700' }}>Rendez-vous ({dayRdvs.length})</Text>
        </Pressable>
        <Pressable onPress={() => setSubTab('tasks')} style={[styles.subBtn, { backgroundColor: subTab === 'tasks' ? colors.primary : colors.card, borderColor: colors.border }]}>
          <Text style={{ color: subTab === 'tasks' ? '#FFF' : colors.textMuted, fontWeight: '700' }}>Tâches ({dayTasks.length})</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ padding: 18, gap: 12 }}>
        {subTab === 'rdv' ? (
          dayRdvs.length === 0 ? (
            <Text style={{ textAlign: 'center', color: colors.textMuted, marginTop: 24 }}>Aucun rendez-vous ce jour.</Text>
          ) : (
            dayRdvs.map((a) => (
              <View key={a.id} style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={styles.cardTop}>
                  <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 13 }}>{a.timeSlot}</Text>
                  <Text style={{ color: a.status === 'Confirmé' ? colors.mint : colors.warning, fontWeight: '700', fontSize: 12 }}>{a.status}</Text>
                </View>
                <Text style={[TYPOGRAPHY.h3, { color: colors.text, marginTop: 6 }]}>{a.title}</Text>
                <View style={styles.cardBottom}>
                  <Text style={{ color: colors.textMuted, fontSize: 14 }}>{a.withName}</Text>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    {a.status !== 'Confirmé' && (
                      <Pressable onPress={() => confirmAppointment(a.id)} style={[styles.smallAction, { backgroundColor: colors.mint }]}>
                        <Text style={{ color: '#FFF', fontWeight: '700', fontSize: 13 }}>Confirmer</Text>
                      </Pressable>
                    )}
                    <Pressable onPress={() => onJoinCall(a.withName, a.initials)} style={[styles.smallAction, { backgroundColor: colors.primary }]}>
                      <Text style={{ color: '#FFF', fontWeight: '700', fontSize: 13 }}>Rejoindre</Text>
                    </Pressable>
                  </View>
                </View>
              </View>
            ))
          )
        ) : (
          dayTasks.map((t) => (
            <Pressable key={t.id} onPress={() => toggleTask(t.id)} style={[styles.taskRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Ionicons name={t.done ? 'checkbox' : 'square-outline'} size={24} color={t.done ? colors.primary : colors.textMuted} />
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.text, fontSize: 15, fontWeight: '600', textDecorationLine: t.done ? 'line-through' : 'none', opacity: t.done ? 0.5 : 1 }}>
                  {t.title}
                </Text>
                <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 2 }}>Rappel · {t.time}</Text>
              </View>
            </Pressable>
          ))
        )}
      </ScrollView>

      <Modal visible={showModal} transparent animationType="slide">
        <View style={styles.backdrop}>
          <View style={[styles.sheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[TYPOGRAPHY.h3, { color: colors.text }]}>
              {subTab === 'rdv' ? `Nouveau RDV (${selectedDay})` : `Nouvelle tâche (${selectedDay})`}
            </Text>
            <TextInput value={title} onChangeText={setTitle} placeholder="Titre..." placeholderTextColor={colors.textMuted}
              style={[styles.mInput, { backgroundColor: colors.bg, borderColor: colors.border, color: colors.text }]} />
            <TextInput value={slot} onChangeText={setSlot} placeholder="Heure / créneau" placeholderTextColor={colors.textMuted}
              style={[styles.mInput, { backgroundColor: colors.bg, borderColor: colors.border, color: colors.text }]} />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Pressable onPress={() => setShowModal(false)} style={[styles.mBtn, { backgroundColor: colors.bg }]}>
                <Text style={{ color: colors.textMuted, fontWeight: '600' }}>Annuler</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  if (!title.trim()) return;
                  if (subTab === 'rdv') {
                    createAppointment({ title: title.trim(), day: selectedDay, timeSlot: slot, withName: 'Sarah Kalala', initials: 'SK' });
                  } else {
                    addTask(selectedDay, title.trim(), slot);
                  }
                  setTitle('');
                  setShowModal(false);
                }}
                style={[styles.mBtn, { backgroundColor: colors.primary }]}
              >
                <Text style={{ color: '#FFF', fontWeight: '700' }}>Enregistrer</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 18, paddingVertical: 10 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logo: { width: 30, height: 30 },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 9, borderRadius: RADIUS.full },
  weekRow: { flexDirection: 'row', gap: 6, paddingHorizontal: 16, paddingBottom: 12 },
  dayCard: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: RADIUS.md, borderWidth: 1 },
  subTabs: { flexDirection: 'row', gap: 10, paddingHorizontal: 18 },
  subBtn: { flex: 1, paddingVertical: 10, borderRadius: RADIUS.md, borderWidth: 1, alignItems: 'center' },
  card: { padding: 16, borderRadius: RADIUS.lg, borderWidth: 1 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between' },
  cardBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 14 },
  smallAction: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: RADIUS.md },
  taskRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: RADIUS.lg, borderWidth: 1 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', padding: 20 },
  sheet: { borderRadius: RADIUS.xl, borderWidth: 1, padding: 20, gap: 12 },
  mInput: { borderWidth: 1, borderRadius: RADIUS.md, padding: 13, fontSize: 15 },
  mBtn: { flex: 1, paddingVertical: 13, borderRadius: RADIUS.md, alignItems: 'center' },
});
