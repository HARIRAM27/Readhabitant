
const paymentModel = require('../models/paymentSchema');
const borrowingModel = require('../models/borrowingSchema');
const bookModel = require('../models/booksSchema');
const crypto = require('crypto');

const createPayment = async (req, res) => {
    try {
        let { borrowingId, paymentType } = req.body;

        if (!borrowingId || !paymentType) {
            return res.status(400).send({
                Message: "Borrowing ID and payment type are required"
            });
        }

        if (!['Rental', 'Deposit'].includes(paymentType)) {
            return res.status(400).send({
                Message: "Invalid payment type"
            });
        }

        let borrowing = await borrowingModel.findById(borrowingId);

        if (!borrowing) {
            return res.status(404).send({
                Message: "Borrowing not found"
            });
        }

        if (borrowing.borrowerId.toString() !== req.user.id) {
            return res.status(403).send({
                Message: "You cannot pay for this borrowing"
            });
        }

        if (borrowing.status !== 'Pending Handover') {
            return res.status(400).send({
                Message: "Payment is allowed only before handover"
            });
        }

        let book = await bookModel.findById(borrowing.bookId);

        if (!book) {
            return res.status(404).send({
                Message: "Book not found"
            });
        }

        let amount;

        if (paymentType === 'Rental') {

            if (book.bookType !== 'Rented' || book.rentalPrice <= 0) {
                return res.status(400).send({
                    Message: "This book does not require rental payment"
                });
            }

            amount = book.rentalPrice;

        } else {

            if (book.bookType !== 'Free with Deposit' || book.depositAmount <= 0) {
                return res.status(400).send({
                    Message: "This book does not require a deposit"
                });
            }

            amount = book.depositAmount;
        }

        let existingPayment = await paymentModel.findOne({
            borrowingId: borrowingId,
            paymentType: paymentType
        });

        if (existingPayment) {
            return res.status(409).send({
                Message: "Payment already exists for this borrowing",
                data: existingPayment
            });
        }

        let transactionId = "READ-" + crypto.randomBytes(6).toString('hex');

        let data = await paymentModel.create({
            userId: req.user.id,
            borrowingId: borrowingId,
            amount: amount,
            paymentType: paymentType,
            transactionId: transactionId
        });

        res.status(201).send({
            Message: "Dummy payment created successfully",
            data: data
        });

    }
    catch (err) {
        res.status(500).send({
            Message: "SERVER ERROR"
        });
        console.log(err);
    }
};

const simulatePayment = async (req, res) => {
    try {
        let { paymentStatus } = req.body;

        if (!['Success', 'Failed'].includes(paymentStatus)) {
            return res.status(400).send({
                Message: "Payment status must be Success or Failed"
            });
        }

        let payment = await paymentModel.findOne({
            _id: req.params.id,
            userId: req.user.id
        });

        if (!payment) {
            return res.status(404).send({
                Message: "Payment not found"
            });
        }

        if (payment.paymentStatus !== 'Pending') {
            return res.status(400).send({
                Message: "Payment is already processed"
            });
        }

        payment.paymentStatus = paymentStatus;

        await payment.save();

        res.status(200).send({
            Message: "Dummy payment processed",
            data: payment
        });

    }
    catch (err) {
        res.status(500).send({
            Message: "SERVER ERROR"
        });
        console.log(err);
    }
};

const getMyPayments = async (req, res) => {
    try {
        let data = await paymentModel.find({
            userId: req.user.id
        })
        .populate({
            path: 'borrowingId',
            populate: {
                path: 'bookId',
                select: 'title author coverImage'
            }
        })
        .sort({ createdAt: -1 });

        res.status(200).send(data);
    }
    catch (err) {
        res.status(500).send({
            Message: "SERVER ERROR"
        });
        console.log(err);
    }
};

const getPaymentById = async (req, res) => {
    try {
        let data = await paymentModel.findOne({
            _id: req.params.id,
            userId: req.user.id
        }).populate('borrowingId');

        if (!data) {
            return res.status(404).send({
                Message: "Payment not found"
            });
        }

        res.status(200).send(data);
    }
    catch (err) {
        res.status(500).send({
            Message: "SERVER ERROR"
        });
        console.log(err);
    }
};

const refundPayment = async (req, res) => {
    try {
        let payment = await paymentModel.findById(req.params.id);

        if (!payment) {
            return res.status(404).send({
                Message: "Payment not found"
            });
        }

        let borrowing = await borrowingModel.findById(
            payment.borrowingId
        );

        if (!borrowing) {
            return res.status(404).send({
                Message: "Borrowing not found"
            });
        }

        if (payment.paymentType !== 'Deposit') {
            return res.status(400).send({
                Message: "Only security deposits can be refunded"
            });
        }

        if (payment.paymentStatus !== 'Success') {
            return res.status(400).send({
                Message: "Only successful payments can be refunded"
            });
        }

        if (borrowing.status !== 'Completed') {
            return res.status(400).send({
                Message: "Book must be returned before refund"
            });
        }

        payment.paymentStatus = 'Refunded';

        await payment.save();

        res.status(200).send({
            Message: "Dummy deposit refund completed",
            data: payment
        });

    }
    catch (err) {
        res.status(500).send({
            Message: "SERVER ERROR"
        });
        console.log(err);
    }
};


module.exports = {
    createPayment,
    simulatePayment,
    getMyPayments,
    getPaymentById,
    refundPayment
};
