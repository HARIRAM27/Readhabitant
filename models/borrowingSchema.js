const mongoose = require('mongoose')

const borrowingSchema  = mongoose.Schema({
    requestId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "BorrowRequests",
        required: [true, "Request ID is required"],
        unique: true
    },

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

    startDate: {
        type: Date,
        default: null
    },

    dueDate: {
        type: Date,
        required: [true, "Due date is required"]
    },

    returnDate: {
        type: Date,
        default: null
    },

    // Handover OTP details

    handoverOTP: {
        type: String,
        default: null,
        select: false
    },

    handoverOTPExpires: {
        type: Date,
        default: null,
        select: false
    },

    handoverAttempts: {
        type: Number,
        default: 0,
        select: false
    },

    handoverConfirmed: {
        type: Boolean,
        default: false
    },

    // Return details

    returnRequestedAt: {
        type: Date,
        default: null
    },

    returnConfirmedAt: {
        type: Date,
        default: null
    },

    returnConfirmed: {
        type: Boolean,
        default: false
    },

    status: {
        type: String,
        enum: [
            "Pending Handover",
            "Active",
            "Return Requested",
            "Completed",
            "Overdue"
        ],
        default: "Pending Handover"
    },

    handoverOTPResendCount: {
        type: Number,
        default: 0,
        select: false
    },

    handoverOTPLastSentAt: {
        type: Date,
        default: null,
        select: false
    },

    returnOTP: {
    type: String,
    default: null,
    select: false
    },

    returnOTPExpires: {
        type: Date,
        default: null,
        select: false
    },

    returnOTPAttempts: {
        type: Number,
        default: 0,
        select: false
    },

    returnOTPResendCount: {
        type: Number,
        default: 0,
        select: false
    },

    returnOTPLastSentAt: {
        type: Date,
        default: null,
        select: false
    },

    requestedDays: {
        type: Number,
        required: true,
        min: 1
    },
},{timestamps: true})

const borrowingModel = mongoose.model('Borrowings', borrowingSchema)

module.exports = borrowingModel