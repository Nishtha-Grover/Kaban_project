import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import {
    getTasks,
    getTaskHistory,
    enforceTaskJson,
    postImportBrowser,
    postUndoBoard,
    postResetBoard,
    postImportLibrary,
    postCreateTask,
    patchUpdateTask,
    deleteTask,
    handleTaskError
} from '../controllers/tasksController.js';

export const tasksRouter = Router();
tasksRouter.use(requireAuth);

tasksRouter.get('/', getTasks);
tasksRouter.get('/history', getTaskHistory);

tasksRouter.use(enforceTaskJson);
tasksRouter.post('/import-browser', postImportBrowser);
tasksRouter.post('/undo', postUndoBoard);
tasksRouter.post('/reset', postResetBoard);
tasksRouter.post('/import-library', postImportLibrary);
tasksRouter.post('/', postCreateTask);
tasksRouter.patch('/:id', patchUpdateTask);
tasksRouter.delete('/:id', deleteTask);

tasksRouter.use(handleTaskError);
