const mongoose = require('mongoose');

const bookSchema = mongoose.Schema({

    title: {
        type: String,
        required: [true, "Book title is required"],
        minlength: [2, "Title must contain at least 2 characters"]
    },

    author: {
        type: String,
        required: [true, "Author name is required"],
    },

    description: {
        type: String,
        required: [true, "Book description is required"],
        minlength: [10, "Description must contain at least 10 characters"]
    },

    category: {
        type: String,
        required: [true, "Category is required"],
        enum: [
            "Fiction",
            "Non-Fiction",
            "Science",
            "Technology",
            "History",
            "Biography",
            "Fantasy",
            "Mystery",
            "Education",
            "Self-Help",
            "Other"
        ]
    },

    coverImage: {
        type: String,
        required: [true, "Book cover image is required"]
    },

    condition: {
        type: String,
        required: [true, "Book condition is required"],
        enum: ["New", "Like New", "Good", "Fair"]
    },

    bookType: {
        type: String,
        required: [true, "Book type is required"],
        enum: ["Free", "Paid"]
    },

    rentalPrice: {
        type: Number,
        required: [true, "Rental price is required"],
        min: [0, "Rental price cannot be negative"],
        default: 0
    },

    depositAmount: {
        type: Number,
        required: [true, "Deposit amount is required"],
        min: [0, "Deposit amount cannot be negative"],
        default: 0
    },

    borrowingDays: {
        type: Number,
        required: [true, "Borrowing days are required"],
        min: [1, "Minimum borrowing period is 1 day"]
    },

    ownerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Users",
        required: [true, "Book owner ID is required"]
    },

    availability: {
        type: String,
        enum: ["Available", "Borrowed", "Unavailable"],
        default: "Available"
    }

}, { timestamps: true });

const bookModel = mongoose.model('Book', bookSchema);

module.exports = bookModel;