import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import {
    postSeedDemo,
    getExportWorkspace,
    getInsights,
    getCollectionDocuments,
    handleStudioError
} from '../controllers/studioController.js';

export const studioRouter = Router();
studioRouter.use(requireAuth);
studioRouter.post('/seed', postSeedDemo);
studioRouter.get('/export', getExportWorkspace);
studioRouter.get('/insights', getInsights);
studioRouter.get('/collections/:collection', getCollectionDocuments);
studioRouter.use(handleStudioError);
