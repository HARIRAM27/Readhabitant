const express = require('express');
const paymentRouter = express.Router();

const {
    createPayment,
    simulatePayment,
    getMyPayments,
    getPaymentById,
    refundPayment
} = require('../controllers/paymentController');

const {normalMiddleware} = require('../middlewares/authentication');

paymentRouter.use(normalMiddleware);

paymentRouter.post('/', createPayment);

paymentRouter.patch('/simulate/:id', simulatePayment);

paymentRouter.get('/my-payments', getMyPayments);

paymentRouter.get('/:id', getPaymentById);

paymentRouter.patch('/refund/:id', refundPayment);

module.exports = paymentRouter;