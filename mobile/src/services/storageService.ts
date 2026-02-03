import AsyncStorage from '@react-native-async-storage/async-storage';
import { ActionItem, SyncPayload } from '../shared/types';

/**
 * Local Storage Service
 * 
 * Manages offline data storage and sync queue using AsyncStorage
 */

const STORAGE_KEYS = {
  ACTION_ITEMS: '@action_items',
  SYNC_QUEUE: '@sync_queue',
  LAST_SYNC: '@last_sync',
  DELETED_ITEMS: '@deleted_items'
};

export interface SyncQueueItem {
  id: string;
  action: 'create' | 'update' | 'delete';
  item?: ActionItem;
  timestamp: string;
}

class StorageService {
  /**
   * Get all locally stored action items
   */
  async getLocalItems(): Promise<ActionItem[]> {
    try {
      const json = await AsyncStorage.getItem(STORAGE_KEYS.ACTION_ITEMS);
      return json ? JSON.parse(json) : [];
    } catch (error) {
      console.error('[Storage] Error getting local items:', error);
      return [];
    }
  }
  
  /**
   * Save action items to local storage
   */
  async saveLocalItems(items: ActionItem[]): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.ACTION_ITEMS, JSON.stringify(items));
    } catch (error) {
      console.error('[Storage] Error saving local items:', error);
      throw error;
    }
  }
  
  /**
   * Add a single item to local storage
   */
  async addLocalItem(item: ActionItem): Promise<void> {
    const items = await this.getLocalItems();
    items.push(item);
    await this.saveLocalItems(items);
  }
  
  /**
   * Update a single item in local storage
   */
  async updateLocalItem(id: string, updates: Partial<ActionItem>): Promise<void> {
    const items = await this.getLocalItems();
    const index = items.findIndex(item => item.id === id);
    
    if (index !== -1) {
      items[index] = { ...items[index], ...updates, updatedAt: new Date().toISOString() };
      await this.saveLocalItems(items);
    }
  }
  
  /**
   * Delete a single item from local storage
   */
  async deleteLocalItem(id: string): Promise<void> {
    const items = await this.getLocalItems();
    const filtered = items.filter(item => item.id !== id);
    await this.saveLocalItems(filtered);
    
    // Track deleted item for sync
    await this.trackDeletedItem(id);
  }
  
  /**
   * Get sync queue
   */
  async getSyncQueue(): Promise<SyncQueueItem[]> {
    try {
      const json = await AsyncStorage.getItem(STORAGE_KEYS.SYNC_QUEUE);
      return json ? JSON.parse(json) : [];
    } catch (error) {
      console.error('[Storage] Error getting sync queue:', error);
      return [];
    }
  }
  
  /**
   * Add item to sync queue
   */
  async addToSyncQueue(queueItem: SyncQueueItem): Promise<void> {
    try {
      const queue = await this.getSyncQueue();
      queue.push(queueItem);
      await AsyncStorage.setItem(STORAGE_KEYS.SYNC_QUEUE, JSON.stringify(queue));
    } catch (error) {
      console.error('[Storage] Error adding to sync queue:', error);
    }
  }
  
  /**
   * Clear sync queue
   */
  async clearSyncQueue(): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.SYNC_QUEUE, JSON.stringify([]));
    } catch (error) {
      console.error('[Storage] Error clearing sync queue:', error);
    }
  }
  
  /**
   * Get last sync timestamp
   */
  async getLastSyncTimestamp(): Promise<string> {
    try {
      const timestamp = await AsyncStorage.getItem(STORAGE_KEYS.LAST_SYNC);
      return timestamp || new Date(0).toISOString();
    } catch (error) {
      console.error('[Storage] Error getting last sync timestamp:', error);
      return new Date(0).toISOString();
    }
  }
  
  /**
   * Update last sync timestamp
   */
  async updateLastSyncTimestamp(timestamp: string): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.LAST_SYNC, timestamp);
    } catch (error) {
      console.error('[Storage] Error updating last sync timestamp:', error);
    }
  }
  
  /**
   * Track deleted item for sync
   */
  private async trackDeletedItem(id: string): Promise<void> {
    try {
      const json = await AsyncStorage.getItem(STORAGE_KEYS.DELETED_ITEMS);
      const deletedIds: string[] = json ? JSON.parse(json) : [];
      deletedIds.push(id);
      await AsyncStorage.setItem(STORAGE_KEYS.DELETED_ITEMS, JSON.stringify(deletedIds));
    } catch (error) {
      console.error('[Storage] Error tracking deleted item:', error);
    }
  }
  
  /**
   * Get deleted items for sync
   */
  async getDeletedItems(): Promise<string[]> {
    try {
      const json = await AsyncStorage.getItem(STORAGE_KEYS.DELETED_ITEMS);
      return json ? JSON.parse(json) : [];
    } catch (error) {
      console.error('[Storage] Error getting deleted items:', error);
      return [];
    }
  }
  
  /**
   * Clear deleted items
   */
  async clearDeletedItems(): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.DELETED_ITEMS, JSON.stringify([]));
    } catch (error) {
      console.error('[Storage] Error clearing deleted items:', error);
    }
  }
  
  /**
   * Clear all local data
   */
  async clearAll(): Promise<void> {
    try {
      await AsyncStorage.multiRemove(Object.values(STORAGE_KEYS));
    } catch (error) {
      console.error('[Storage] Error clearing all data:', error);
    }
  }
}

export const storageService = new StorageService();
