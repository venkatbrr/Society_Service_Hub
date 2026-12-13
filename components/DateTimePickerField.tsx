import React, { useState } from 'react';
import {
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker, {
  DateTimePickerEvent,
} from '@react-native-community/datetimepicker';
import { Verandah } from '../constants/Colors';

interface DateTimePickerFieldProps {
  label: string;
  date: string;
  time: string;
  onChangeDate: (next: string) => void;
  onChangeTime: (next: string) => void;
}

function formatDateValue(d: Date): string {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function formatTimeValue(d: Date): string {
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${min}`;
}

function parseToDate(dateStr: string, timeStr: string): Date {
  const fallback = new Date();
  const datePart = dateStr.trim() || formatDateValue(fallback);
  const timePart = timeStr.trim() || formatTimeValue(fallback);
  const parsed = new Date(`${datePart}T${timePart}:00`);
  return isNaN(parsed.getTime()) ? fallback : parsed;
}

function formatDateDisplay(dateStr: string): string {
  if (!dateStr.trim()) return 'Select date';
  const parsed = new Date(`${dateStr.trim()}T00:00:00`);
  if (isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function formatTimeDisplay(timeStr: string): string {
  if (!timeStr.trim()) return 'Select time';
  const [hStr, mStr] = timeStr.trim().split(':');
  const h = parseInt(hStr, 10);
  const m = parseInt(mStr, 10);
  if (isNaN(h) || isNaN(m)) return timeStr;
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d.toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

export default function DateTimePickerField({
  label,
  date,
  time,
  onChangeDate,
  onChangeTime,
}: DateTimePickerFieldProps) {
  const [pickerMode, setPickerMode] = useState<'date' | 'time' | null>(null);

  const handleNativeChange = (
    event: DateTimePickerEvent,
    selectedDate?: Date
  ) => {
    if (Platform.OS === 'android') {
      setPickerMode(null);
    }
    if (event.type === 'dismissed' || !selectedDate) {
      return;
    }
    if (pickerMode === 'date') {
      onChangeDate(formatDateValue(selectedDate));
    } else if (pickerMode === 'time') {
      onChangeTime(formatTimeValue(selectedDate));
    }
  };

  if (Platform.OS === 'web') {
    const webInputStyle: React.CSSProperties = {
      width: '100%',
      boxSizing: 'border-box',
      backgroundColor: Verandah.card,
      borderWidth: 1,
      borderStyle: 'solid',
      borderColor: Verandah.border,
      borderRadius: 12,
      padding: '11px 12px',
      fontSize: 15,
      color: Verandah.textInk,
      fontFamily: 'PlusJakartaSans-Regular, sans-serif',
      outline: 'none',
      cursor: 'pointer',
    };

    return (
      <View>
        <Text style={styles.label}>{label}</Text>
        <View style={styles.row}>
          <View style={{ flex: 1.3 }}>
            {React.createElement('input', {
              type: 'date',
              value: date,
              onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
                onChangeDate(e.target.value),
              style: webInputStyle,
            })}
          </View>
          <View style={{ flex: 1 }}>
            {React.createElement('input', {
              type: 'time',
              value: time,
              onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
                onChangeTime(e.target.value),
              style: webInputStyle,
            })}
          </View>
        </View>
      </View>
    );
  }

  return (
    <View>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.row}>
        <TouchableOpacity
          style={[styles.pickerBtn, { flex: 1.3 }]}
          onPress={() => setPickerMode('date')}
          activeOpacity={0.7}
        >
          <Ionicons
            name="calendar-outline"
            size={18}
            color={Verandah.textSecondary}
          />
          <Text
            style={[
              styles.pickerText,
              !date.trim() && styles.pickerPlaceholder,
            ]}
            numberOfLines={1}
          >
            {formatDateDisplay(date)}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.pickerBtn, { flex: 1 }]}
          onPress={() => setPickerMode('time')}
          activeOpacity={0.7}
        >
          <Ionicons
            name="time-outline"
            size={18}
            color={Verandah.textSecondary}
          />
          <Text
            style={[
              styles.pickerText,
              !time.trim() && styles.pickerPlaceholder,
            ]}
            numberOfLines={1}
          >
            {formatTimeDisplay(time)}
          </Text>
        </TouchableOpacity>
      </View>

      {pickerMode !== null && (
        <View style={styles.nativePickerWrap}>
          <DateTimePicker
            value={parseToDate(date, time)}
            mode={pickerMode}
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onChange={handleNativeChange}
          />
          {Platform.OS === 'ios' && (
            <TouchableOpacity
              style={styles.iosDoneBtn}
              onPress={() => setPickerMode(null)}
            >
              <Text style={styles.iosDoneText}>Done</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  label: {
    fontFamily: 'PlusJakartaSans-SemiBold',
    fontSize: 13,
    color: Verandah.textSecondary,
    marginBottom: 6,
    marginTop: 14,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  pickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Verandah.card,
    borderWidth: 1,
    borderColor: Verandah.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  pickerText: {
    fontFamily: 'PlusJakartaSans-Regular',
    fontSize: 15,
    color: Verandah.textInk,
    flexShrink: 1,
  },
  pickerPlaceholder: {
    color: Verandah.textSubtle,
  },
  nativePickerWrap: {
    marginTop: 8,
    backgroundColor: Verandah.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Verandah.border,
    overflow: 'hidden',
  },
  iosDoneBtn: {
    alignSelf: 'flex-end',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  iosDoneText: {
    fontFamily: 'PlusJakartaSans-SemiBold',
    fontSize: 14,
    color: Verandah.accent,
  },
});
