const wishlistModel = require('../models/wishlistSchema');
const bookModel = require('../models/booksSchema');
const mongoose = require('mongoose');

const getWishlist = async (req, res) => {

    try {

        const wishlist = await wishlistModel.findOne({
            userId: req.user.id
        }).populate('books');

        if (!wishlist) {
            return res.status(200).send({
                Message: "Wishlist is empty",
                Data: []
            });
        }

        return res.status(200).send({
            Message: "Wishlist fetched successfully",
            Data: wishlist.books
        });

    }
    catch (err) {

        console.log(err);

        return res.status(500).send({
            Message: "SERVER ERROR"
        });
    }
};

const addToWishlist = async (req, res) => {

    try {

        const bookId = req.params.bookId;
        const userId = req.user.id;

        if (!mongoose.Types.ObjectId.isValid(bookId)) {
            return res.status(400).send({
                Message: "Invalid Book ID"
            });
        }

        const book = await bookModel.findById(bookId);

        if (!book) {
            return res.status(404).send({
                Message: "Book not found"
            });
        }

        if (book.ownerId.toString() === userId) {
            return res.status(400).send({
                Message: "You cannot add your own book to wishlist"
            });
        }

        const wishlist = await wishlistModel.findOneAndUpdate(
            { userId: userId },
            {
                $addToSet: {
                    books: bookId
                }
            },
            {
                upsert: true,
                returnDocument: 'after',
                runValidators: true,
                setDefaultsOnInsert: true
            }
        ).populate('books');

        return res.status(200).send({
            Message: "Book added to wishlist successfully",
            Data: wishlist.books
        });

    }
    catch (err) {

        console.log(err);

        return res.status(500).send({
            Message: "SERVER ERROR"
        });
    }
};

const removeFromWishlist = async (req, res) => {

    try {

        const bookId = req.params.bookId;
        const userId = req.user.id;

        if (!mongoose.Types.ObjectId.isValid(bookId)) {
            return res.status(400).send({
                Message: "Invalid Book ID"
            });
        }

        const wishlist = await wishlistModel.findOneAndUpdate(
            { userId: userId },
            {
                $pull: {
                    books: bookId
                }
            },
            {
                returnDocument: 'after'
            }
        ).populate('books');

        if (!wishlist) {
            return res.status(404).send({
                Message: "Wishlist not found"
            });
        }

        return res.status(200).send({
            Message: "Book removed from wishlist successfully",
            Data: wishlist.books
        });

    }
    catch (err) {

        console.log(err);

        return res.status(500).send({
            Message: "SERVER ERROR"
        });
    }
};


module.exports = {
    getWishlist,
    addToWishlist,
    removeFromWishlist
};