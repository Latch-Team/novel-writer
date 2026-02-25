import { Router } from 'express';
import synopsisRouter from './synopsis.js';
import chapterRouter from './chapter.js';
import reviewRouter from './review.js';

const router = Router();

router.use('/synopsis', synopsisRouter);
router.use('/chapter', chapterRouter);
router.use('/review', reviewRouter);

export default router;

