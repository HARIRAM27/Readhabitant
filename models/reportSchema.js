const mongoose = require('mongoose');

const reportSchema = mongoose.Schema({

    reporterId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Users',
        required: true
    },

    borrowingId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Borrowings',
        required: true
    },

    reportedUserId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Users',
        required: true
    },

    reportType: {
        type: String,
        enum: [
            "Missing Book",
            "Damaged Book",
            "Borrowing Issue",
            "Other"
        ],
        required: true
    },

    description: {
        type: String,
        required: true,
        minlength: 10,
        maxlength: 1000
    },

    followUp: {
        type: String,
        default: "",
        maxlength: 1000
    },

    status: {
        type: String,
        enum: [
            "Pending",
            "Under Review",
            "Resolved",
            "Rejected"
        ],
        default: "Pending"
    }

}, {
    timestamps: true
});

const reportModel = mongoose.model('Report', reportSchema);

module.exports = reportModel;