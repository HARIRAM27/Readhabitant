const express = require('express');

const borrowingRouter = express.Router();

const {normalMiddleware} = require('../middlewares/authentication');

const {verifyHandover,resendHandoverOTP,getActiveBorrowings,
    getBorrowingHistory,getBorrowingById,requestReturn,confirmReturn,verifyReturn,resendReturnOTP} = require('../controllers/borrowingController');

borrowingRouter.use(normalMiddleware);

borrowingRouter.post('/verify-handover/:id', verifyHandover);
borrowingRouter.post('/resend-handover-otp/:id', resendHandoverOTP);

borrowingRouter.get('/active', getActiveBorrowings);
borrowingRouter.get('/history', getBorrowingHistory);
borrowingRouter.get('/details/:id', getBorrowingById);

borrowingRouter.patch('/request-return/:id', requestReturn);
borrowingRouter.post('/verify-return/:id', verifyReturn);
borrowingRouter.patch('/confirm-return/:id', confirmReturn);

borrowingRouter.post('/resend-return-otp/:id', resendReturnOTP);

module.exports = borrowingRouter;