import { ActionItem, CreateActionItemDTO, UpdateActionItemDTO, FilterOptions, SortOptions } from '../../../shared/types';
import { v4 as uuidv4 } from 'uuid';
import { filterActionItems, sortActionItems } from '../../../shared/utils';

/**
 * In-Memory Data Store
 * 
 * In a production app, this would be replaced with a proper database
 * like PostgreSQL, MongoDB, or Firebase.
 * 
 * Design Decision: Using Map for O(1) lookups by ID
 */
class ActionItemStore {
  private items: Map<string, ActionItem> = new Map();
  
  constructor() {
    // Initialize with sample data
    this.seedData();
  }
  
  private seedData() {
    const sampleItems: CreateActionItemDTO[] = [
      {
        title: 'Send project proposal',
        description: 'Send the Q1 project proposal to stakeholders',
        type: 'email',
        dueDate: new Date(Date.now() + 86400000).toISOString(), // Tomorrow
        priority: 'high',
        metadata: {
          recipient: 'stakeholder@example.com',
          subject: 'Q1 Project Proposal',
          body: 'Please find attached the project proposal for Q1.',
          sent: false
        }
      },
      {
        title: 'Team meeting',
        description: 'Weekly sync with the development team',
        type: 'calendar',
        dueDate: new Date(Date.now() + 172800000).toISOString(), // 2 days
        priority: 'medium',
        metadata: {
          location: 'Conference Room A',
          attendees: ['dev1@example.com', 'dev2@example.com'],
          duration: 60,
          inviteSent: false
        }
      },
      {
        title: 'Review code PRs',
        description: 'Review pending pull requests',
        type: 'task',
        dueDate: new Date().toISOString(), // Today
        priority: 'high'
      },
      {
        title: 'Submit expense report',
        description: 'Monthly expense report submission',
        type: 'reminder',
        dueDate: new Date(Date.now() + 259200000).toISOString(), // 3 days
        priority: 'low',
        metadata: {
          notificationSent: false,
          repeatInterval: 'monthly'
        }
      }
    ];
    
    sampleItems.forEach(item => this.create(item));
  }
  
  create(dto: CreateActionItemDTO): ActionItem {
    const now = new Date().toISOString();
    const item: ActionItem = {
      id: uuidv4(),
      ...dto,
      status: 'pending',
      createdAt: now,
      updatedAt: now,
      syncStatus: 'synced'
    };
    
    this.items.set(item.id, item);
    return item;
  }
  
  findById(id: string): ActionItem | undefined {
    return this.items.get(id);
  }
  
  findAll(filters?: FilterOptions, sort?: SortOptions): ActionItem[] {
    let items = Array.from(this.items.values());
    
    if (filters) {
      items = filterActionItems(items, filters);
    }
    
    if (sort) {
      items = sortActionItems(items, sort);
    }
    
    return items;
  }
  
  update(id: string, dto: UpdateActionItemDTO): ActionItem | undefined {
    const item = this.items.get(id);
    if (!item) return undefined;
    
    const updatedItem: ActionItem = {
      ...item,
      ...dto,
      updatedAt: new Date().toISOString()
    };
    
    this.items.set(id, updatedItem);
    return updatedItem;
  }
  
  delete(id: string): boolean {
    return this.items.delete(id);
  }
  
  // Sync endpoint support
  getItemsModifiedSince(timestamp: string): ActionItem[] {
    return Array.from(this.items.values()).filter(
      item => new Date(item.updatedAt) > new Date(timestamp)
    );
  }
  
  batchUpdate(items: ActionItem[]): void {
    items.forEach(item => {
      this.items.set(item.id, item);
    });
  }
  
  batchDelete(ids: string[]): void {
    ids.forEach(id => this.items.delete(id));
  }
}

export const actionItemStore = new ActionItemStore();
