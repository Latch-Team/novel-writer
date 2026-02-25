import { Router } from 'express';
import bookSettingsRouter from './bookSettings.js';
import chapterSummariesRouter from './chapterSummaries.js';
import chapterRouter from './chapter.js';
import reviewRouter from './review.js';

const router = Router();

router.use('/bookSettings', bookSettingsRouter);
router.use('/chapterSummaries', chapterSummariesRouter);
router.use('/chapter', chapterRouter);
router.use('/review', reviewRouter);

export default router;
