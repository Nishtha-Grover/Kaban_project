import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import {
    enforceAuthRequest,
    getMe,
    postLogin,
    postLogout,
    postRegister
} from '../controllers/authController.js';

export const authRouter = Router();
authRouter.use(enforceAuthRequest);
authRouter.get('/me', requireAuth, getMe);
authRouter.post('/login', postLogin);
authRouter.post('/logout', postLogout);
authRouter.post('/register', postRegister);
