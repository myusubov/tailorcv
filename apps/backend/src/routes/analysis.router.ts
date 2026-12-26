import { Router } from 'express';
import { requireClerkAuth } from '../middleware/auth';
import { listAnalysesController } from '../controllers/analysis.controller';

export const analysisRouter = Router();

analysisRouter.get('/', requireClerkAuth, listAnalysesController);
