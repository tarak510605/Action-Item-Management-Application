import express, { Request, Response } from 'express';
import { actionItemStore } from '../store/actionItemStore';
import { integrationService } from '../services/integrationService';
import { 
  CreateActionItemDTO, 
  UpdateActionItemDTO, 
  FilterOptions, 
  SortOptions,
  SyncPayload,
  SyncResponse,
  APIResponse 
} from '../../../shared/types';
import { asyncHandler, AppError } from '../middleware/errorHandler';

const router = express.Router();

/**
 * GET /api/action-items
 * Get all action items with optional filtering and sorting
 */
router.get('/', asyncHandler(async (req: Request, res: Response) => {
  const filters: FilterOptions = {
    status: req.query.status as any,
    priority: req.query.priority as any,
    type: req.query.type as any,
    dueDateFrom: req.query.dueDateFrom as string,
    dueDateTo: req.query.dueDateTo as string
  };
  
  const sort: SortOptions | undefined = req.query.sortBy ? {
    field: req.query.sortBy as any,
    order: (req.query.order as any) || 'asc'
  } : undefined;
  
  const items = actionItemStore.findAll(filters, sort);
  
  const response: APIResponse<typeof items> = {
    success: true,
    data: items
  };
  
  res.json(response);
}));

/**
 * GET /api/action-items/:id
 * Get a single action item by ID
 */
router.get('/:id', asyncHandler(async (req: Request, res: Response) => {
  const item = actionItemStore.findById(req.params.id);
  
  if (!item) {
    throw new AppError(404, 'Action item not found');
  }
  
  const response: APIResponse<typeof item> = {
    success: true,
    data: item
  };
  
  res.json(response);
}));

/**
 * POST /api/action-items
 * Create a new action item
 */
router.post('/', asyncHandler(async (req: Request, res: Response) => {
  const dto: CreateActionItemDTO = req.body;
  
  // Validation
  if (!dto.title || !dto.type || !dto.dueDate || !dto.priority) {
    throw new AppError(400, 'Missing required fields');
  }
  
  const item = actionItemStore.create(dto);
  
  // Process integration if needed
  await integrationService.processActionItem(item);
  
  const response: APIResponse<typeof item> = {
    success: true,
    data: item,
    message: 'Action item created successfully'
  };
  
  res.status(201).json(response);
}));

/**
 * PUT /api/action-items/:id
 * Update an action item
 */
router.put('/:id', asyncHandler(async (req: Request, res: Response) => {
  const dto: UpdateActionItemDTO = req.body;
  const item = actionItemStore.update(req.params.id, dto);
  
  if (!item) {
    throw new AppError(404, 'Action item not found');
  }
  
  // Process integration if status changed or metadata updated
  await integrationService.processActionItem(item);
  
  const response: APIResponse<typeof item> = {
    success: true,
    data: item,
    message: 'Action item updated successfully'
  };
  
  res.json(response);
}));

/**
 * DELETE /api/action-items/:id
 * Delete an action item
 */
router.delete('/:id', asyncHandler(async (req: Request, res: Response) => {
  const deleted = actionItemStore.delete(req.params.id);
  
  if (!deleted) {
    throw new AppError(404, 'Action item not found');
  }
  
  const response: APIResponse<null> = {
    success: true,
    message: 'Action item deleted successfully'
  };
  
  res.json(response);
}));

/**
 * POST /api/action-items/:id/complete
 * Mark an action item as completed
 */
router.post('/:id/complete', asyncHandler(async (req: Request, res: Response) => {
  const item = actionItemStore.update(req.params.id, { status: 'completed' });
  
  if (!item) {
    throw new AppError(404, 'Action item not found');
  }
  
  const response: APIResponse<typeof item> = {
    success: true,
    data: item,
    message: 'Action item marked as completed'
  };
  
  res.json(response);
}));

/**
 * POST /api/action-items/sync
 * Sync offline changes with the server
 */
router.post('/sync', asyncHandler(async (req: Request, res: Response) => {
  const payload: SyncPayload = req.body;
  
  // Get server changes since last sync
  const serverUpdates = actionItemStore.getItemsModifiedSince(payload.lastSyncTimestamp);
  
  // Apply client changes to server
  actionItemStore.batchUpdate(payload.changes);
  actionItemStore.batchDelete(payload.deletions);
  
  // Detect conflicts (simplified: if item was modified on both sides)
  const conflicts = serverUpdates.filter(serverItem => 
    payload.changes.some(clientItem => 
      clientItem.id === serverItem.id && 
      new Date(serverItem.updatedAt) > new Date(payload.lastSyncTimestamp)
    )
  );
  
  const syncResponse: SyncResponse = {
    updates: serverUpdates.filter(item => !conflicts.includes(item)),
    conflicts: conflicts,
    deletions: [], // In production, track deleted items
    serverTimestamp: new Date().toISOString()
  };
  
  const response: APIResponse<SyncResponse> = {
    success: true,
    data: syncResponse,
    message: 'Sync completed successfully'
  };
  
  res.json(response);
}));

export default router;
