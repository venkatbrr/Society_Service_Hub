import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { Verandah } from '../constants/Colors';

interface RepublishModalProps {
  visible: boolean;
  itemName: string;
  onClose: () => void;
  onConfirm: (cutoffAt: string | null, deliveryAt: string | null) => void;
}

function todayStr(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function combineDateTime(dateStr: string, timeStr: string): string | null {
  if (!dateStr.trim() || !timeStr.trim()) return null;
  const d = new Date(`${dateStr.trim()}T${timeStr.trim()}:00`);
  return isNaN(d.getTime()) ? null : d.toISOString();
}

export default function RepublishModal({
  visible,
  itemName,
  onClose,
  onConfirm,
}: RepublishModalProps) {
  const [cutoffDate, setCutoffDate] = useState(todayStr());
  const [cutoffTime, setCutoffTime] = useState('18:00');
  const [deliveryDate, setDeliveryDate] = useState(todayStr());
  const [deliveryTime, setDeliveryTime] = useState('20:00');

  useEffect(() => {
    if (visible) {
      const today = todayStr();
      setCutoffDate(today);
      setCutoffTime('18:00');
      setDeliveryDate(today);
      setDeliveryTime('20:00');
    }
  }, [visible]);

  const handleConfirm = () => {
    onConfirm(
      combineDateTime(cutoffDate, cutoffTime),
      combineDateTime(deliveryDate, deliveryTime)
    );
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.title}>Republish "{itemName}"</Text>
          <Text style={styles.subtitle}>
            Set closing and delivery times for today&apos;s batch.
          </Text>

          <Text style={styles.label}>Orders Close At (YYYY-MM-DD &amp; HH:mm)</Text>
          <View style={styles.row}>
            <TextInput
              style={[styles.input, { flex: 1.3 }]}
              value={cutoffDate}
              onChangeText={setCutoffDate}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={Verandah.textSubtle}
            />
            <TextInput
              style={[styles.input, { flex: 1 }]}
              value={cutoffTime}
              onChangeText={setCutoffTime}
              placeholder="18:00"
              placeholderTextColor={Verandah.textSubtle}
            />
          </View>

          <Text style={styles.label}>Delivery / Pickup Time (YYYY-MM-DD &amp; HH:mm)</Text>
          <View style={styles.row}>
            <TextInput
              style={[styles.input, { flex: 1.3 }]}
              value={deliveryDate}
              onChangeText={setDeliveryDate}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={Verandah.textSubtle}
            />
            <TextInput
              style={[styles.input, { flex: 1 }]}
              value={deliveryTime}
              onChangeText={setDeliveryTime}
              placeholder="20:00"
              placeholderTextColor={Verandah.textSubtle}
            />
          </View>

          <View style={styles.actions}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.confirmBtn} onPress={handleConfirm}>
              <Text style={styles.confirmText}>Republish</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 55, 50, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: Verandah.card,
    borderRadius: 18,
    padding: 22,
    borderWidth: 1,
    borderColor: Verandah.border,
    ...Verandah.shadowRaised,
  },
  title: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 18,
    color: Verandah.textInk,
  },
  subtitle: {
    fontFamily: 'PlusJakartaSans-Regular',
    fontSize: 13,
    color: Verandah.textSecondary,
    marginTop: 4,
  },
  label: {
    fontFamily: 'PlusJakartaSans-Medium',
    fontSize: 12,
    color: Verandah.textSecondary,
    marginTop: 14,
    marginBottom: 6,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  input: {
    backgroundColor: Verandah.surface,
    borderWidth: 1,
    borderColor: Verandah.borderStrong,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: 'PlusJakartaSans-Regular',
    fontSize: 14,
    color: Verandah.textInk,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 22,
  },
  cancelBtn: {
    flex: 1,
    backgroundColor: Verandah.cream,
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: 'center',
  },
  cancelText: {
    fontFamily: 'PlusJakartaSans-SemiBold',
    fontSize: 14,
    color: Verandah.textSecondary,
  },
  confirmBtn: {
    flex: 1,
    backgroundColor: Verandah.primary,
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: 'center',
  },
  confirmText: {
    fontFamily: 'PlusJakartaSans-SemiBold',
    fontSize: 14,
    color: Verandah.primaryFg,
  },
});
