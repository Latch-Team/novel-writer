import { Router } from 'express';
import synopsisRouter from './synopsis.js';
import chapterRouter from './chapter.js';

const router = Router();

router.use('/synopsis', synopsisRouter);
router.use('/chapter', chapterRouter);

export default router;

