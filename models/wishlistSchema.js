const mongoose = require('mongoose');

const wishlistSchema = mongoose.Schema({

    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Users',
        required: true,
        unique: true
    },

    books: [
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Book'
        }
    ]

}, {
    timestamps: true
});

const wishlistModel = mongoose.model(
    'Wishlist',
    wishlistSchema
);

module.exports = wishlistModel;