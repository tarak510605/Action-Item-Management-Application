import axios, { AxiosInstance } from 'axios';
import Constants from 'expo-constants';
import { 
  ActionItem, 
  CreateActionItemDTO, 
  UpdateActionItemDTO, 
  FilterOptions,
  SortOptions,
  SyncPayload,
  SyncResponse,
  APIResponse 
} from '../shared/types';

/**
 * API Client for Action Item Manager
 * 
 * Handles all HTTP requests to the backend API
 */

// Get API URL from environment or use default
// For development: Replace with your computer's IP address
// For production: Replace with your actual API URL
const API_URL = __DEV__ 
  ? 'http://10.0.43.166:3000/api'  // Your computer's local IP
  : 'https://your-api-domain.com/api';

class APIClient {
  private client: AxiosInstance;
  
  constructor() {
    this.client = axios.create({
      baseURL: API_URL,
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json',
      },
    });
    
    // Request interceptor for logging
    this.client.interceptors.request.use(
      (config) => {
        console.log(`[API] ${config.method?.toUpperCase()} ${config.url}`);
        return config;
      },
      (error) => {
        console.error('[API] Request error:', error);
        return Promise.reject(error);
      }
    );
    
    // Response interceptor for error handling
    this.client.interceptors.response.use(
      (response) => response,
      (error) => {
        console.error('[API] Response error:', error.response?.data || error.message);
        throw error;
      }
    );
  }
  
  /**
   * Get all action items with optional filters and sorting
   */
  async getActionItems(filters?: FilterOptions, sort?: SortOptions): Promise<ActionItem[]> {
    const params: any = {};
    
    if (filters) {
      Object.assign(params, filters);
    }
    
    if (sort) {
      params.sortBy = sort.field;
      params.order = sort.order;
    }
    
    const response = await this.client.get<APIResponse<ActionItem[]>>('/action-items', { params });
    return response.data.data || [];
  }
  
  /**
   * Get a single action item by ID
   */
  async getActionItem(id: string): Promise<ActionItem> {
    const response = await this.client.get<APIResponse<ActionItem>>(`/action-items/${id}`);
    if (!response.data.data) {
      throw new Error('Action item not found');
    }
    return response.data.data;
  }
  
  /**
   * Create a new action item
   */
  async createActionItem(dto: CreateActionItemDTO): Promise<ActionItem> {
    const response = await this.client.post<APIResponse<ActionItem>>('/action-items', dto);
    if (!response.data.data) {
      throw new Error('Failed to create action item');
    }
    return response.data.data;
  }
  
  /**
   * Update an existing action item
   */
  async updateActionItem(id: string, dto: UpdateActionItemDTO): Promise<ActionItem> {
    const response = await this.client.put<APIResponse<ActionItem>>(`/action-items/${id}`, dto);
    if (!response.data.data) {
      throw new Error('Failed to update action item');
    }
    return response.data.data;
  }
  
  /**
   * Delete an action item
   */
  async deleteActionItem(id: string): Promise<void> {
    await this.client.delete(`/action-items/${id}`);
  }
  
  /**
   * Mark an action item as completed
   */
  async completeActionItem(id: string): Promise<ActionItem> {
    const response = await this.client.post<APIResponse<ActionItem>>(`/action-items/${id}/complete`);
    if (!response.data.data) {
      throw new Error('Failed to complete action item');
    }
    return response.data.data;
  }
  
  /**
   * Sync offline changes with the server
   */
  async syncActionItems(payload: SyncPayload): Promise<SyncResponse> {
    const response = await this.client.post<APIResponse<SyncResponse>>('/action-items/sync', payload);
    if (!response.data.data) {
      throw new Error('Sync failed');
    }
    return response.data.data;
  }
  
  /**
   * Check API health
   */
  async checkHealth(): Promise<boolean> {
    try {
      await this.client.get('/health');
      return true;
    } catch {
      return false;
    }
  }
}

export const apiClient = new APIClient();
