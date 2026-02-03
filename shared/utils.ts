import { ActionItem, FilterOptions, SortOptions, Priority } from './types';

/**
 * Utility functions for action item operations
 */

export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

export function filterActionItems(
  items: ActionItem[],
  filters: FilterOptions
): ActionItem[] {
  return items.filter(item => {
    if (filters.status && item.status !== filters.status) return false;
    if (filters.priority && item.priority !== filters.priority) return false;
    if (filters.type && item.type !== filters.type) return false;
    
    if (filters.dueDateFrom) {
      const itemDate = new Date(item.dueDate);
      const fromDate = new Date(filters.dueDateFrom);
      if (itemDate < fromDate) return false;
    }
    
    if (filters.dueDateTo) {
      const itemDate = new Date(item.dueDate);
      const toDate = new Date(filters.dueDateTo);
      if (itemDate > toDate) return false;
    }
    
    return true;
  });
}

export function sortActionItems(
  items: ActionItem[],
  sort: SortOptions
): ActionItem[] {
  const sorted = [...items];
  
  sorted.sort((a, b) => {
    let compareValue = 0;
    
    switch (sort.field) {
      case 'dueDate':
        compareValue = new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
        break;
      case 'priority':
        const priorityMap: Record<Priority, number> = { low: 1, medium: 2, high: 3 };
        compareValue = priorityMap[a.priority] - priorityMap[b.priority];
        break;
      case 'createdAt':
        compareValue = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        break;
      case 'updatedAt':
        compareValue = new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();
        break;
    }
    
    return sort.order === 'asc' ? compareValue : -compareValue;
  });
  
  return sorted;
}

export function isOverdue(item: ActionItem): boolean {
  return new Date(item.dueDate) < new Date() && item.status !== 'completed';
}

export function formatDate(dateString: string): string {
  const date = new Date(dateString);
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  
  if (date.toDateString() === today.toDateString()) {
    return 'Today';
  } else if (date.toDateString() === tomorrow.toDateString()) {
    return 'Tomorrow';
  } else {
    return date.toLocaleDateString();
  }
}
