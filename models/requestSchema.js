
const mongoose = require('mongoose');

const requestSchema = mongoose.Schema({

    bookId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Book",
        required: [true, "Book ID is required"]
    },

    lenderId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Users",
        required: [true, "Lender ID is required"]
    },

    borrowerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Users",
        required: [true, "Borrower ID is required"]
    },

    requestedDays: {
        type: Number,
        required: [true, "Requested days are required"],
        min: [1, "Minimum borrowing period is 1 day"]
    },

    status: {
        type: String,
        enum: ["Pending", "Approved", "Rejected", "Cancelled", "Completed"],
        default: "Pending"
    },

    requestDate: {
        type: Date,
        default: Date.now
    },

    approvedDate: {
    type: Date
    },

    rejectedDate: {
        type: Date
    },


}, { timestamps: true });

const requestModel = mongoose.model('BorrowRequests', requestSchema);

module.exports = requestModel;
