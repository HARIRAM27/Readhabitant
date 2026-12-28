const mongoose = require('mongoose');

const reviewSchema = mongoose.Schema({

    borrowingId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Borrowings',
        required: true
    },

    reviewerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Users',
        required: true
    },

    revieweeId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Users',
        required: true
    },

    rating: {
        type: Number,
        required: true,
        min: 1,
        max: 5
    },

    comment: {
        type: String,
        maxlength: 500,
        default: ""
    }

}, {
    timestamps: true
});

// One review per borrowing per reviewer
reviewSchema.index(
    { borrowingId: 1, reviewerId: 1 },
    { unique: true }
);

const reviewModel = mongoose.model('Review', reviewSchema);

module.exports = reviewModel;