const mongoose = require('mongoose');

const paymentSchema = mongoose.Schema({

    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Users',
        required: true
    },

    borrowingId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Borrowings',
        required: true
    },

    amount: {
        type: Number,
        required: true,
        min: 1
    },

    paymentType: {
        type: String,
        enum: ['Rental', 'Deposit'],
        required: true
    },

    paymentStatus: {
        type: String,
        enum: ['Pending', 'Success', 'Failed', 'Refunded'],
        default: 'Pending'
    },

    transactionId: {
        type: String,
        required: true,
        unique: true
    }

}, { timestamps: true });

paymentSchema.index(
    { borrowingId: 1, paymentType: 1 },
    { unique: true }
);

const paymentModel = mongoose.model('Payment', paymentSchema);

module.exports = paymentModel;