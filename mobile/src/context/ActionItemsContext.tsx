import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { ActionItem, CreateActionItemDTO, UpdateActionItemDTO, FilterOptions, SortOptions } from '../shared/types';
import { apiClient } from '../services/apiClient';
import { storageService } from '../services/storageService';
import { syncService } from '../services/syncService';
import { notificationService } from '../services/notificationService';
import { integrationService } from '../services/integrationService';
import { filterActionItems, sortActionItems } from '../shared/utils';

/**
 * Action Items Context
 * 
 * Provides global state management for action items
 * Handles both online and offline operations
 */

interface ActionItemsContextType {
  items: ActionItem[];
  loading: boolean;
  error: string | null;
  isOnline: boolean;
  
  // CRUD operations
  fetchItems: () => Promise<void>;
  createItem: (dto: CreateActionItemDTO) => Promise<void>;
  updateItem: (id: string, dto: UpdateActionItemDTO) => Promise<void>;
  deleteItem: (id: string) => Promise<void>;
  completeItem: (id: string) => Promise<void>;
  
  // Filtering and sorting
  applyFilters: (filters: FilterOptions) => void;
  applySorting: (sort: SortOptions) => void;
  clearFilters: () => void;
  
  // Sync
  syncItems: () => Promise<void>;
}

const ActionItemsContext = createContext<ActionItemsContextType | undefined>(undefined);

export function useActionItems() {
  const context = useContext(ActionItemsContext);
  if (!context) {
    throw new Error('useActionItems must be used within ActionItemsProvider');
  }
  return context;
}

interface Props {
  children: ReactNode;
}

export function ActionItemsProvider({ children }: Props) {
  const [items, setItems] = useState<ActionItem[]>([]);
  const [filteredItems, setFilteredItems] = useState<ActionItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState(true);
  const [currentFilters, setCurrentFilters] = useState<FilterOptions>({});
  const [currentSort, setCurrentSort] = useState<SortOptions | undefined>();
  
  // Load items on mount
  useEffect(() => {
    // Request notification permissions
    notificationService.registerForPushNotifications();
    
    loadItems();
    
    // Set up sync listener
    const unsubscribe = syncService.onSync((success) => {
      if (success) {
        loadItems();
      }
    });
    
    return unsubscribe;
  }, []);
  
  // Apply filters and sorting when items or filters change
  useEffect(() => {
    let result = [...items];
    
    if (Object.keys(currentFilters).length > 0) {
      result = filterActionItems(result, currentFilters);
    }
    
    if (currentSort) {
      result = sortActionItems(result, currentSort);
    }
    
    setFilteredItems(result);
  }, [items, currentFilters, currentSort]);
  
  /**
   * Load items from local storage or API
   */
  async function loadItems() {
    setLoading(true);
    setError(null);
    
    try {
      // Always load from local storage first for instant UI
      const localItems = await storageService.getLocalItems();
      setItems(localItems);
      
      // Then try to sync with API in background
      try {
        const online = await syncService.isOnline();
        setIsOnline(online);
        
        if (online) {
          const apiItems = await apiClient.getActionItems();
          setItems(apiItems);
          await storageService.saveLocalItems(apiItems);
        }
      } catch (err) {
        console.log('[Context] Working offline - API not available');
        setIsOnline(false);
        // Continue with local items - no error thrown
      }
    } catch (err) {
      console.error('[Context] Error loading items:', err);
      setError(err instanceof Error ? err.message : 'Failed to load items');
    } finally {
      setLoading(false);
    }
  }
  
  /**
   * Create a new action item
   */
  async function createItem(dto: CreateActionItemDTO) {
    setLoading(true);
    setError(null);
    
    try {
      const online = await syncService.isOnline();
      
      if (online) {
        // Create via API
        const newItem = await apiClient.createActionItem(dto);
        setItems(prev => [...prev, newItem]);
        
        // Schedule notification for reminder
        await notificationService.scheduleActionItemReminder(newItem);
        
        // Process integrations (email/calendar)
        await integrationService.processActionItem(newItem);
      } else {
        // Create locally and queue for sync
        const now = new Date().toISOString();
        const newItem: ActionItem = {
          id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          ...dto,
          status: 'pending',
          createdAt: now,
          updatedAt: now,
          syncStatus: 'pending',
          locallyModified: true
        };
        
        await syncService.queueCreate(newItem);
        setItems(prev => [...prev, newItem]);
        
        // Schedule notification
        await notificationService.scheduleActionItemReminder(newItem);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create item');
      throw err;
    } finally {
      setLoading(false);
    }
  }
  
  /**
   * Update an action item
   */
  async function updateItem(id: string, dto: UpdateActionItemDTO) {
    setLoading(true);
    setError(null);
    
    try {
      const online = await syncService.isOnline();
      
      if (online) {
        // Update via API
        const updatedItem = await apiClient.updateActionItem(id, dto);
        setItems(prev => prev.map(item => item.id === id ? updatedItem : item));
      } else {
        // Update locally and queue for sync
        const existingItem = items.find(item => item.id === id);
        if (existingItem) {
          const updatedItem: ActionItem = {
            ...existingItem,
            ...dto,
            updatedAt: new Date().toISOString(),
            syncStatus: 'pending',
            locallyModified: true
          };
          
          await syncService.queueUpdate(updatedItem);
          setItems(prev => prev.map(item => item.id === id ? updatedItem : item));
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update item');
      throw err;
    } finally {
      setLoading(false);
    }
  }
  
  /**
   * Delete an action item
   */
  async function deleteItem(id: string) {
    setLoading(true);
    setError(null);
    
    try {
      const online = await syncService.isOnline();
      
      // Cancel any scheduled notifications for this item
      await notificationService.cancelAllNotificationsForItem(id);
      
      if (online) {
        // Delete via API
        await apiClient.deleteActionItem(id);
        setItems(prev => prev.filter(item => item.id !== id));
      } else {
        // Delete locally and queue for sync
        await syncService.queueDelete(id);
        setItems(prev => prev.filter(item => item.id !== id));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete item');
      throw err;
    } finally {
      setLoading(false);
    }
  }
  
  /**
   * Mark an action item as completed
   */
  async function completeItem(id: string) {
    await updateItem(id, { status: 'completed' });
  }
  
  /**
   * Fetch items from API
   */
  async function fetchItems() {
    await loadItems();
  }
  
  /**
   * Apply filters
   */
  function applyFilters(filters: FilterOptions) {
    setCurrentFilters(filters);
  }
  
  /**
   * Apply sorting
   */
  function applySorting(sort: SortOptions) {
    setCurrentSort(sort);
  }
  
  /**
   * Clear all filters
   */
  function clearFilters() {
    setCurrentFilters({});
    setCurrentSort(undefined);
  }
  
  /**
   * Sync items with server
   */
  async function syncItems() {
    setLoading(true);
    try {
      const success = await syncService.sync();
      if (success) {
        await loadItems();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sync failed');
    } finally {
      setLoading(false);
    }
  }
  
  const value: ActionItemsContextType = {
    items: filteredItems,
    loading,
    error,
    isOnline,
    fetchItems,
    createItem,
    updateItem,
    deleteItem,
    completeItem,
    applyFilters,
    applySorting,
    clearFilters,
    syncItems
  };
  
  return (
    <ActionItemsContext.Provider value={value}>
      {children}
    </ActionItemsContext.Provider>
  );
}
