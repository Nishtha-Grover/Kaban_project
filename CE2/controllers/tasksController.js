import { listTasks } from '../services/tasks.js';
import { mutateTaskWithAudit } from '../services/taskAudit.js';
import { runWorkspaceTransaction } from '../services/transactions.js';
import { migrateTasks } from '../services/migrateTasks.js';
import { boardHistory, rememberBoard, undoBoard, resetDatabaseBoard, importLibraryBatch } from '../services/boardHistory.js';

export async function getTasks(req, res, next) {
    try { res.json(await listTasks(req.user.id, req.query)); }
    catch (error) { next(error); }
}

export async function getTaskHistory(req, res, next) {
    try { res.set('Cache-Control', 'no-store').json(await boardHistory(req.user.id)); }
    catch (error) { next(error); }
}

export function enforceTaskJson(req, res, next) {
    if (!['POST', 'PATCH', 'DELETE'].includes(req.method)) return next();
    if (req.get('Sec-Fetch-Site') === 'cross-site') {
        return res.status(403).json({ error: { code: 'CROSS_SITE', message: 'Use this application to change tasks.' } });
    }
    if (!req.is('application/json')) {
        return res.status(415).json({ error: { code: 'JSON_REQUIRED', message: 'Send an application/json request.' } });
    }
    next();
}

export async function postImportBrowser(req, res, next) {
    try {
        const result = await runWorkspaceTransaction(req.user.id, context => migrateTasks(req.user.id, req.body, context));
        res.status(result.alreadyImported ? 200 : 201).json(result);
    } catch (error) { next(error); }
}

export function createBoardBatchHandler(action) {
    return async (req, res, next) => {
        try { res.json(await runWorkspaceTransaction(req.user.id, context => action(req.user.id, req.body, context))); }
        catch (error) { next(error); }
    };
}

export const postUndoBoard = createBoardBatchHandler(undoBoard);
export const postResetBoard = createBoardBatchHandler(resetDatabaseBoard);
export const postImportLibrary = createBoardBatchHandler(importLibraryBatch);

export async function postCreateTask(req, res, next) {
    try {
        res.status(201).json({
            task: await runWorkspaceTransaction(
                req.user.id,
                context => rememberBoard(req.user.id, context, 'Create task', () => mutateTaskWithAudit('create', req.user.id, null, req.body, context))
            )
        });
    } catch (error) { next(error); }
}

export async function patchUpdateTask(req, res, next) {
    try {
        res.json({
            task: await runWorkspaceTransaction(
                req.user.id,
                context => rememberBoard(req.user.id, context, 'Edit or move task', () => mutateTaskWithAudit('update', req.user.id, req.params.id, req.body, context))
            )
        });
    } catch (error) { next(error); }
}

export async function deleteTask(req, res, next) {
    try {
        await runWorkspaceTransaction(
            req.user.id,
            context => rememberBoard(req.user.id, context, 'Delete task', () => mutateTaskWithAudit('delete', req.user.id, req.params.id, req.body, context))
        );
        res.status(204).end();
    } catch (error) { next(error); }
}

export function handleTaskError(error, req, res, next) {
    if (['MIGRATION_INVALID', 'TASK_VALIDATION', 'TASK_CONFLICT', 'TASK_NOT_FOUND', 'WORKSPACE_UNAVAILABLE', 'TRANSACTIONS_REQUIRED'].includes(error.code)) {
        return res.status(error.status).json({
            error: {
                code: error.code,
                message: error.message,
                ...(error.fields ? { fields: error.fields } : {})
            }
        });
    }
    next(error);
}
