import { apiClient } from './apiClient';
import { storageService, SyncQueueItem } from './storageService';
import { ActionItem, SyncPayload } from '../shared/types';

/**
 * Sync Service
 * 
 * Handles synchronization between local storage and server
 * Implements conflict resolution using last-write-wins strategy
 */

class SyncService {
  private isSyncing = false;
  private syncCallbacks: Array<(success: boolean) => void> = [];
  
  /**
   * Check if device is online
   * In production, use @react-native-community/netinfo
   */
  async isOnline(): Promise<boolean> {
    // For now, assume online. In production, use NetInfo
    return true;
  }
  
  /**
   * Perform full sync with server
   */
  async sync(): Promise<boolean> {
    if (this.isSyncing) {
      console.log('[Sync] Already syncing, skipping...');
      return false;
    }
    
    const online = await this.isOnline();
    if (!online) {
      console.log('[Sync] Device is offline, skipping sync');
      return false;
    }
    
    this.isSyncing = true;
    
    try {
      console.log('[Sync] Starting sync...');
      
      // Get local changes from sync queue
      const queue = await storageService.getSyncQueue();
      const deletedIds = await storageService.getDeletedItems();
      const lastSync = await storageService.getLastSyncTimestamp();
      
      // Build sync payload
      const changes: ActionItem[] = [];
      for (const queueItem of queue) {
        if (queueItem.action !== 'delete' && queueItem.item) {
          changes.push(queueItem.item);
        }
      }
      
      const payload: SyncPayload = {
        changes,
        deletions: deletedIds,
        lastSyncTimestamp: lastSync
      };
      
      // Send sync request to server
      const response = await apiClient.syncActionItems(payload);
      
      // Apply server updates to local storage
      const localItems = await storageService.getLocalItems();
      let updatedItems = [...localItems];
      
      // Apply server updates
      for (const serverItem of response.updates) {
        const index = updatedItems.findIndex(item => item.id === serverItem.id);
        if (index !== -1) {
          updatedItems[index] = serverItem;
        } else {
          updatedItems.push(serverItem);
        }
      }
      
      // Handle conflicts (last-write-wins: prefer server version)
      for (const conflictItem of response.conflicts) {
        const index = updatedItems.findIndex(item => item.id === conflictItem.id);
        if (index !== -1) {
          console.log(`[Sync] Resolving conflict for item ${conflictItem.id} - using server version`);
          updatedItems[index] = conflictItem;
        }
      }
      
      // Remove deleted items
      updatedItems = updatedItems.filter(item => !response.deletions.includes(item.id));
      
      // Save updated items
      await storageService.saveLocalItems(updatedItems);
      
      // Clear sync queue and deleted items
      await storageService.clearSyncQueue();
      await storageService.clearDeletedItems();
      
      // Update last sync timestamp
      await storageService.updateLastSyncTimestamp(response.serverTimestamp);
      
      console.log('[Sync] Sync completed successfully');
      this.notifySyncCallbacks(true);
      
      return true;
    } catch (error) {
      console.error('[Sync] Sync failed:', error);
      this.notifySyncCallbacks(false);
      return false;
    } finally {
      this.isSyncing = false;
    }
  }
  
  /**
   * Queue a create operation for sync
   */
  async queueCreate(item: ActionItem): Promise<void> {
    const queueItem: SyncQueueItem = {
      id: item.id,
      action: 'create',
      item,
      timestamp: new Date().toISOString()
    };
    
    await storageService.addToSyncQueue(queueItem);
    await storageService.addLocalItem(item);
  }
  
  /**
   * Queue an update operation for sync
   */
  async queueUpdate(item: ActionItem): Promise<void> {
    const queueItem: SyncQueueItem = {
      id: item.id,
      action: 'update',
      item,
      timestamp: new Date().toISOString()
    };
    
    await storageService.addToSyncQueue(queueItem);
    await storageService.updateLocalItem(item.id, item);
  }
  
  /**
   * Queue a delete operation for sync
   */
  async queueDelete(id: string): Promise<void> {
    const queueItem: SyncQueueItem = {
      id,
      action: 'delete',
      timestamp: new Date().toISOString()
    };
    
    await storageService.addToSyncQueue(queueItem);
    await storageService.deleteLocalItem(id);
  }
  
  /**
   * Register a callback to be notified when sync completes
   */
  onSync(callback: (success: boolean) => void): () => void {
    this.syncCallbacks.push(callback);
    
    // Return unsubscribe function
    return () => {
      this.syncCallbacks = this.syncCallbacks.filter(cb => cb !== callback);
    };
  }
  
  private notifySyncCallbacks(success: boolean): void {
    this.syncCallbacks.forEach(callback => callback(success));
  }
}

export const syncService = new SyncService();
