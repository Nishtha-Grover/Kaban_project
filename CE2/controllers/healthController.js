import { databaseReady } from '../database.js';

export function getHealth(req, res) {
    res.set('Cache-Control', 'no-store').json({
        status: 'ok',
        service: 'FlowForge API',
        database: databaseReady() ? 'connected' : 'not-connected'
    });
}
