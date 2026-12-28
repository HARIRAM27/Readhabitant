const reviewModel = require('../models/reviewSchema');
const borrowingModel = require('../models/borrowingSchema');
const mongoose = require('mongoose');

const submitReview = async (req, res) => {

    try {

        const { borrowingId, rating, comment } = req.body;

        const reviewerId = req.user.id;

        if (!borrowingId || rating === undefined) {
            return res.status(400).send({
                Message: "Borrowing ID and rating are required"
            });
        }

        if (!mongoose.Types.ObjectId.isValid(borrowingId)) {
            return res.status(400).send({
                Message: "Invalid Borrowing ID"
            });
        }

        if (!Number.isInteger(Number(rating)) ||
            Number(rating) < 1 ||
            Number(rating) > 5) {

            return res.status(400).send({
                Message: "Rating must be an integer between 1 and 5"
            });
        }

        if (comment && comment.length > 500) {
            return res.status(400).send({
                Message: "Comment cannot exceed 500 characters"
            });
        }

        const borrowing = await borrowingModel.findById(borrowingId);

        if (!borrowing) {
            return res.status(404).send({
                Message: "Borrowing record not found"
            });
        }

        if (borrowing.status !== "Completed") {
            return res.status(400).send({
                Message: "Reviews are allowed only after completed borrowing"
            });
        }

        let revieweeId;

        if (borrowing.borrowerId.toString() === reviewerId) {
            revieweeId = borrowing.lenderId;
        }
        else if (borrowing.lenderId.toString() === reviewerId) {
            revieweeId = borrowing.borrowerId;
        }
        else {
            return res.status(403).send({
                Message: "You are not part of this borrowing"
            });
        }

        const existingReview = await reviewModel.findOne({
            borrowingId,
            reviewerId
        });

        if (existingReview) {
            return res.status(409).send({
                Message: "You have already reviewed this borrowing"
            });
        }

        const review = await reviewModel.create({

            borrowingId,
            reviewerId,
            revieweeId,
            rating: Number(rating),
            comment: comment || ""

        });

        return res.status(201).send({
            Message: "Review submitted successfully",
            Data: review
        });

    }
    catch (err) {

        console.log(err);

        if (err.code === 11000) {
            return res.status(409).send({
                Message: "Review already exists for this borrowing"
            });
        }

        if (err.name === "ValidationError") {
            return res.status(400).send({
                Message: err.message
            });
        }

        return res.status(500).send({
            Message: "SERVER ERROR"
        });
    }
};

const getUserReviews = async (req, res) => {

    try {

        const userId = req.params.userId;

        if (!mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).send({
                Message: "Invalid User ID"
            });
        }

        const reviews = await reviewModel.find({
            revieweeId: userId
        })
        .populate('reviewerId', 'name profileImage')
        .populate('borrowingId', 'bookId');

        return res.status(200).send({
            Message: "Reviews fetched successfully",
            TotalReviews: reviews.length,
            Data: reviews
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
    submitReview,
    getUserReviews
};