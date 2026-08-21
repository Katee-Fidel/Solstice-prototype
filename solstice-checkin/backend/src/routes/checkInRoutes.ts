import { Router } from 'express';
import { demoPrinter, getActivity, postCheckIn, postRetry, resetDemo } from '../controllers/checkInController';

export const checkInRouter = Router();
checkInRouter.post('/', postCheckIn);
checkInRouter.post('/retry', postRetry);
checkInRouter.get('/activity', getActivity);
checkInRouter.post('/demo/reset', resetDemo);
checkInRouter.post('/demo/printer', demoPrinter);
