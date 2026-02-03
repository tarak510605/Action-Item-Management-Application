import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ActionItem } from '../shared/types';
import { formatDate, isOverdue } from '../shared/utils';

/**
 * Action Item Card Component
 * 
 * Displays a single action item with touch interactions
 */

interface Props {
  item: ActionItem;
  onPress: () => void;
  onComplete: () => void;
  onDelete: () => void;
}

export function ActionItemCard({ item, onPress, onComplete, onDelete }: Props) {
  const priorityColors: Record<string, string> = {
    low: '#4CAF50',
    medium: '#FF9800',
    high: '#F44336'
  };
  
  const typeIcons: Record<string, keyof typeof Ionicons.glyphMap> = {
    reminder: 'notifications',
    email: 'mail',
    calendar: 'calendar',
    task: 'checkmark-circle'
  };
  
  const overdue = isOverdue(item);
  const completed = item.status === 'completed';
  
  return (
    <TouchableOpacity 
      style={[
        styles.card, 
        completed && styles.completedCard,
        overdue && !completed && styles.overdueCard
      ]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Ionicons 
            name={typeIcons[item.type]} 
            size={20} 
            color={priorityColors[item.priority]} 
          />
          <Text style={[styles.title, completed && styles.completedText]}>
            {item.title}
          </Text>
        </View>
        
        <View style={[styles.priorityBadge, { backgroundColor: priorityColors[item.priority] }]}>
          <Text style={styles.priorityText}>{item.priority.toUpperCase()}</Text>
        </View>
      </View>
      
      {item.description && (
        <Text style={[styles.description, completed && styles.completedText]} numberOfLines={2}>
          {item.description}
        </Text>
      )}
      
      <View style={styles.footer}>
        <View style={styles.dateContainer}>
          <Ionicons name="time-outline" size={14} color="#666" />
          <Text style={[styles.date, overdue && !completed && styles.overdueText]}>
            {formatDate(item.dueDate)}
          </Text>
        </View>
        
        <View style={styles.actions}>
          {!completed && (
            <TouchableOpacity onPress={onComplete} style={styles.actionButton}>
              <Ionicons name="checkmark-circle-outline" size={24} color="#4CAF50" />
            </TouchableOpacity>
          )}
          
          <TouchableOpacity onPress={onDelete} style={styles.actionButton}>
            <Ionicons name="trash-outline" size={22} color="#F44336" />
          </TouchableOpacity>
        </View>
      </View>
      
      {item.locallyModified && (
        <View style={styles.syncBadge}>
          <Ionicons name="cloud-upload-outline" size={12} color="#FF9800" />
          <Text style={styles.syncText}>Pending sync</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  completedCard: {
    opacity: 0.6,
    backgroundColor: '#f5f5f5',
  },
  overdueCard: {
    borderLeftWidth: 4,
    borderLeftColor: '#F44336',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    flex: 1,
  },
  completedText: {
    textDecorationLine: 'line-through',
    color: '#999',
  },
  priorityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  priorityText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#fff',
  },
  description: {
    fontSize: 14,
    color: '#666',
    marginBottom: 12,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  date: {
    fontSize: 13,
    color: '#666',
  },
  overdueText: {
    color: '#F44336',
    fontWeight: '600',
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    padding: 4,
  },
  syncBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  syncText: {
    fontSize: 11,
    color: '#FF9800',
  },
});
