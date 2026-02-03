import React, { useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  Modal,
  Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useActionItems } from '../context/ActionItemsContext';
import { ActionItemCard } from '../components/ActionItemCard';
import { CreateActionItemForm } from '../components/CreateActionItemForm';
import { CreateActionItemDTO, FilterOptions, Status, Priority } from '../shared/types';

/**
 * Home Screen
 * 
 * Main screen displaying all action items with filtering options
 */

export function HomeScreen() {
  const { items, loading, isOnline, fetchItems, createItem, completeItem, deleteItem, applyFilters, clearFilters, syncItems } = useActionItems();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [activeFilter, setActiveFilter] = useState<'all' | 'pending' | 'completed' | 'high'>('all');
  
  const handleRefresh = async () => {
    if (isOnline) {
      await syncItems();
    }
    await fetchItems();
  };
  
  const handleCreateItem = async (dto: CreateActionItemDTO) => {
    try {
      await createItem(dto);
      setShowCreateModal(false);
    } catch (error) {
      Alert.alert('Error', 'Failed to create action item');
    }
  };
  
  const handleCompleteItem = async (id: string) => {
    try {
      await completeItem(id);
    } catch (error) {
      Alert.alert('Error', 'Failed to complete action item');
    }
  };
  
  const handleDeleteItem = (id: string) => {
    Alert.alert(
      'Delete Action Item',
      'Are you sure you want to delete this item?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteItem(id);
            } catch (error) {
              Alert.alert('Error', 'Failed to delete action item');
            }
          }
        }
      ]
    );
  };
  
  const applyQuickFilter = (filter: typeof activeFilter) => {
    setActiveFilter(filter);
    
    const filters: FilterOptions = {};
    
    switch (filter) {
      case 'pending':
        filters.status = 'pending';
        break;
      case 'completed':
        filters.status = 'completed';
        break;
      case 'high':
        filters.priority = 'high';
        break;
      case 'all':
      default:
        clearFilters();
        return;
    }
    
    applyFilters(filters);
  };
  
  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Action Items</Text>
          <Text style={styles.headerSubtitle}>
            {items.length} {items.length === 1 ? 'item' : 'items'}
            {!isOnline && ' • Offline'}
          </Text>
        </View>
        
        <TouchableOpacity onPress={handleRefresh} style={styles.syncButton}>
          <Ionicons name="sync" size={24} color="#2196F3" />
        </TouchableOpacity>
      </View>
      
      {/* Quick Filters */}
      <View style={styles.filterContainer}>
        {[
          { key: 'all', label: 'All', icon: 'list' },
          { key: 'pending', label: 'Pending', icon: 'time' },
          { key: 'completed', label: 'Done', icon: 'checkmark-circle' },
          { key: 'high', label: 'High Priority', icon: 'alert-circle' }
        ].map(({ key, label, icon }) => (
          <TouchableOpacity
            key={key}
            style={[
              styles.filterButton,
              activeFilter === key && styles.filterButtonActive
            ]}
            onPress={() => applyQuickFilter(key as typeof activeFilter)}
          >
            <Ionicons 
              name={icon as any} 
              size={16} 
              color={activeFilter === key ? '#fff' : '#666'} 
            />
            <Text style={[
              styles.filterText,
              activeFilter === key && styles.filterTextActive
            ]}>
              {label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      
      {/* Action Items List */}
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <ActionItemCard
            item={item}
            onPress={() => {/* Navigate to detail screen */}}
            onComplete={() => handleCompleteItem(item.id)}
            onDelete={() => handleDeleteItem(item.id)}
          />
        )}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="document-text-outline" size={64} color="#ccc" />
            <Text style={styles.emptyText}>No action items</Text>
            <Text style={styles.emptySubtext}>
              Tap the + button to create one
            </Text>
          </View>
        }
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={handleRefresh} />
        }
      />
      
      {/* Create Button */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => setShowCreateModal(true)}
      >
        <Ionicons name="add" size={28} color="#fff" />
      </TouchableOpacity>
      
      {/* Create Modal */}
      <Modal
        visible={showCreateModal}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>New Action Item</Text>
          <TouchableOpacity onPress={() => setShowCreateModal(false)}>
            <Ionicons name="close" size={28} color="#333" />
          </TouchableOpacity>
        </View>
        <CreateActionItemForm
          onSubmit={handleCreateItem}
          onCancel={() => setShowCreateModal(false)}
        />
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingTop: 60,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#333',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  syncButton: {
    padding: 8,
  },
  filterContainer: {
    flexDirection: 'row',
    padding: 12,
    gap: 8,
    backgroundColor: '#fff',
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#f0f0f0',
  },
  filterButtonActive: {
    backgroundColor: '#2196F3',
  },
  filterText: {
    fontSize: 13,
    color: '#666',
  },
  filterTextActive: {
    color: '#fff',
    fontWeight: '600',
  },
  listContent: {
    paddingVertical: 8,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 100,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#999',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#ccc',
    marginTop: 8,
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#2196F3',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingTop: 60,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#333',
  },
});
