import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { CreateActionItemDTO, ActionItemType, Priority } from '../shared/types';

/**
 * Create Action Item Form Component
 */

interface Props {
  onSubmit: (dto: CreateActionItemDTO) => void;
  onCancel: () => void;
}

export function CreateActionItemForm({ onSubmit, onCancel }: Props) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<ActionItemType>('task');
  const [priority, setPriority] = useState<Priority>('medium');
  const [dueDate, setDueDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  
  // Type-specific metadata
  const [emailRecipient, setEmailRecipient] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [calendarLocation, setCalendarLocation] = useState('');
  const [calendarDuration, setCalendarDuration] = useState('60');
  
  const handleSubmit = () => {
    if (!title.trim()) {
      alert('Title is required');
      return;
    }
    
    let metadata: any = undefined;
    
    switch (type) {
      case 'email':
        if (emailRecipient && emailSubject) {
          metadata = {
            recipient: emailRecipient,
            subject: emailSubject,
            body: description,
            sent: false
          };
        }
        break;
      case 'calendar':
        metadata = {
          location: calendarLocation,
          duration: parseInt(calendarDuration) || 60,
          attendees: [],
          inviteSent: false
        };
        break;
      case 'reminder':
        metadata = {
          notificationSent: false,
          repeatInterval: 'none' as const
        };
        break;
    }
    
    const dto: CreateActionItemDTO = {
      title: title.trim(),
      description: description.trim() || undefined,
      type,
      priority,
      dueDate: dueDate.toISOString(),
      metadata
    };
    
    onSubmit(dto);
  };
  
  const formatDateTime = (date: Date) => {
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  };
  
  return (
    <ScrollView style={styles.container}>
      <View style={styles.form}>
        <Text style={styles.label}>Title *</Text>
        <TextInput
          style={styles.input}
          value={title}
          onChangeText={setTitle}
          placeholder="Enter action item title"
          placeholderTextColor="#999"
        />
        
        <Text style={styles.label}>Description</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          value={description}
          onChangeText={setDescription}
          placeholder="Enter description (optional)"
          placeholderTextColor="#999"
          multiline
          numberOfLines={3}
        />
        
        <Text style={styles.label}>Type</Text>
        <View style={styles.typeContainer}>
          {(['task', 'reminder', 'email', 'calendar'] as ActionItemType[]).map((t) => (
            <TouchableOpacity
              key={t}
              style={[styles.typeButton, type === t && styles.typeButtonActive]}
              onPress={() => setType(t)}
            >
              <Text style={[styles.typeText, type === t && styles.typeTextActive]}>
                {t.charAt(0).toUpperCase() + t.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        
        {type === 'email' && (
          <>
            <Text style={styles.label}>Email Recipient</Text>
            <TextInput
              style={styles.input}
              value={emailRecipient}
              onChangeText={setEmailRecipient}
              placeholder="recipient@example.com"
              placeholderTextColor="#999"
              keyboardType="email-address"
              autoCapitalize="none"
            />
            
            <Text style={styles.label}>Email Subject</Text>
            <TextInput
              style={styles.input}
              value={emailSubject}
              onChangeText={setEmailSubject}
              placeholder="Email subject"
              placeholderTextColor="#999"
            />
          </>
        )}
        
        {type === 'calendar' && (
          <>
            <Text style={styles.label}>Location</Text>
            <TextInput
              style={styles.input}
              value={calendarLocation}
              onChangeText={setCalendarLocation}
              placeholder="Meeting location (optional)"
              placeholderTextColor="#999"
            />
            
            <Text style={styles.label}>Duration (minutes)</Text>
            <TextInput
              style={styles.input}
              value={calendarDuration}
              onChangeText={setCalendarDuration}
              placeholder="60"
              placeholderTextColor="#999"
              keyboardType="number-pad"
            />
          </>
        )}
        
        <Text style={styles.label}>Priority</Text>
        <View style={styles.priorityContainer}>
          {(['low', 'medium', 'high'] as Priority[]).map((p) => (
            <TouchableOpacity
              key={p}
              style={[
                styles.priorityButton,
                priority === p && (p === 'low' ? styles.lowPriority : p === 'medium' ? styles.mediumPriority : styles.highPriority)
              ]}
              onPress={() => setPriority(p)}
            >
              <Text style={[
                styles.priorityText,
                priority === p && styles.priorityTextActive
              ]}>
                {p.toUpperCase()}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        
        <Text style={styles.label}>Due Date & Time</Text>
        
        {/* Quick Select Buttons */}
        <View style={styles.dateButtonContainer}>
          {[
            { label: 'Today', days: 0 },
            { label: 'Tomorrow', days: 1 },
            { label: '3 Days', days: 3 },
            { label: 'Week', days: 7 }
          ].map(({ label, days }) => (
            <TouchableOpacity
              key={label}
              style={styles.dateButton}
              onPress={() => {
                const date = new Date();
                date.setDate(date.getDate() + days);
                setDueDate(date);
              }}
            >
              <Text style={styles.dateButtonText}>{label}</Text>
            </TouchableOpacity>
          ))}
        </View>
        
        {/* Custom Date/Time Picker */}
        <TouchableOpacity 
          style={styles.customDateButton}
          onPress={() => setShowDatePicker(true)}
        >
          <Ionicons name="calendar-outline" size={20} color="#2196F3" />
          <Text style={styles.customDateText}>{formatDateTime(dueDate)}</Text>
          <Ionicons name="chevron-forward" size={20} color="#999" />
        </TouchableOpacity>
        
        {showDatePicker && (
          <DateTimePicker
            value={dueDate}
            mode="date"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onChange={(event, selectedDate) => {
              setShowDatePicker(Platform.OS === 'ios');
              if (selectedDate) {
                setDueDate(selectedDate);
                if (Platform.OS === 'android') {
                  setShowTimePicker(true);
                }
              }
            }}
          />
        )}
        
        {showTimePicker && (
          <DateTimePicker
            value={dueDate}
            mode="time"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onChange={(event, selectedTime) => {
              setShowTimePicker(Platform.OS === 'ios');
              if (selectedTime) {
                setDueDate(selectedTime);
              }
            }}
          />
        )}
        
        <View style={styles.buttonContainer}>
          <TouchableOpacity style={styles.cancelButton} onPress={onCancel}>
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.submitButton} onPress={handleSubmit}>
            <Ionicons name="checkmark" size={20} color="#fff" />
            <Text style={styles.submitButtonText}>Create</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  form: {
    padding: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginTop: 16,
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#333',
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  typeContainer: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  typeButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    backgroundColor: '#f5f5f5',
  },
  typeButtonActive: {
    backgroundColor: '#2196F3',
    borderColor: '#2196F3',
  },
  typeText: {
    fontSize: 14,
    color: '#666',
  },
  typeTextActive: {
    color: '#fff',
    fontWeight: '600',
  },
  priorityContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  priorityButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    backgroundColor: '#f5f5f5',
    alignItems: 'center',
  },
  lowPriority: {
    backgroundColor: '#4CAF50',
    borderColor: '#4CAF50',
  },
  mediumPriority: {
    backgroundColor: '#FF9800',
    borderColor: '#FF9800',
  },
  highPriority: {
    backgroundColor: '#F44336',
    borderColor: '#F44336',
  },
  priorityText: {
    fontSize: 13,
    color: '#666',
    fontWeight: '600',
  },
  priorityTextActive: {
    color: '#fff',
  },
  dateButtonContainer: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  dateButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#f0f0f0',
  },
  dateButtonText: {
    fontSize: 14,
    color: '#333',
  },
  customDateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#2196F3',
    backgroundColor: '#f0f8ff',
    marginTop: 12,
  },
  customDateText: {
    flex: 1,
    fontSize: 16,
    color: '#2196F3',
    fontWeight: '600',
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
    marginBottom: 40,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    color: '#666',
    fontWeight: '600',
  },
  submitButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 8,
    backgroundColor: '#2196F3',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  submitButtonText: {
    fontSize: 16,
    color: '#fff',
    fontWeight: '600',
  },
});
