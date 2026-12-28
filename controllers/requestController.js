const requestModel = require('../models/requestSchema')
const bookModel = require('../models/booksSchema')
const mongoose = require('mongoose')
const borrowingModel = require('../models/borrowingSchema')
const crypto = require('crypto')

const sendRequest = async (req, res) => {
    try {
        const { bookId, requestedDays } = req.body;

        // Check required fields
        if (!bookId || !requestedDays) {
            return res.status(400).send({
                Message: "Book ID and requested days are required"
            });
        }

        // Find the requested book
        const book = await bookModel.findById(bookId);

        if (!book) {
            return res.status(404).send({
                Message: "Book not found"
            });
        }

        // Check whether book is available
        if (book.availability !== "Available") {
            return res.status(400).send({
                Message: "Book is not available"
            });
        }

        // Prevent requesting your own book
        if (book.ownerId.toString() === req.user.id) {
            return res.status(400).send({
                Message: "You cannot request your own book"
            });
        }

        // Check borrowing period
        if (
            !Number.isInteger(requestedDays) ||
            requestedDays < 1 ||
            requestedDays > book.borrowingDays
        ) {
            return res.status(400).send({
                Message: `Requested days must be between 1 and ${book.borrowingDays}`
            });
        }

        // Check existing pending request
        const existing = await requestModel.findOne({
            bookId: bookId,
            borrowerId: req.user.id,
            status: "Pending"
        });

        if (existing) {
            return res.status(409).send({
                Message: "You already have a pending request for this book"
            });
        }

        // Create request
        const data = await requestModel.create({
            bookId: book._id,
            lenderId: book.ownerId,
            borrowerId: req.user.id,
            requestedDays: requestedDays
        });

        res.status(201).send({
            Message: "Borrow request sent successfully",
            Request: data
        });
    }
    catch (err) {
        console.log(err);

        if (err.name === "ValidationError") {
            return res.status(400).send({
                Message: err.message
            });
        }

        res.status(500).send({
            Message: "SERVER ERROR"
        });
    }
};

const getSentRequests = async (req, res) => {
    try {
        let data = await requestModel.find({
            borrowerId: req.user.id
        })
        .populate('bookId')
        .populate('lenderId', 'name email profileImage');

        res.status(200).send(data);
    }
    catch (err) {
        console.log(err);
        res.status(500).send({
            Message: "SERVER ERROR"
        });
    }
};

const getReceivedRequests = async (req, res) => {
    try {
        let data = await requestModel.find({
            lenderId: req.user.id
        })
        .populate('bookId')
        .populate('borrowerId', 'name email profileImage');

        res.status(200).send(data);
    }
    catch (err) {
        console.log(err);
        res.status(500).send({
            Message: "SERVER ERROR"
        });
    }
};

const getRequestById = async (req, res) => {
    try {
        let id = req.params.id;

        let found = await requestModel.findById(id)
            .populate('bookId')
            .populate('lenderId', 'name email profileImage')
            .populate('borrowerId', 'name email profileImage');

        if (!found) {
            return res.status(404).send({
                Message: "Request not found"
            });
        }

        // Only lender or borrower can view this request
        if (
            found.lenderId._id.toString() !== req.user.id &&
            found.borrowerId._id.toString() !== req.user.id
        ) {
            return res.status(403).send({
                Message: "You are not allowed to view this request"
            });
        }

        res.status(200).send(found);
    }
    catch (err) {
        console.log(err);
        res.status(500).send({ 
            Message: "SERVER ERROR"
        });
    }
};

const approveRequest = async (req, res) => {

    try {

        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).send({
                Message: "Invalid Request ID"
            });
        }

        // Find request
        const found = await requestModel.findById(id);

        if (!found) {
            return res.status(404).send({
                Message: "Request not found"
            });
        }

        // Check lender ownership
        if (found.lenderId.toString() !== req.user.id) {
            return res.status(403).send({
                Message: "Only the lender can approve this request"
            });
        }

        // Check request status
        if (found.status !== "Pending") {
            return res.status(400).send({
                Message: "Request is not pending"
            });
        }

        // Check book availability
        const book = await bookModel.findOneAndUpdate(
            {
                _id: found.bookId,
                availability: "Available"
            },
            {
                availability: "Borrowed"
            },
            {
                new: true
            }
        );

        if (!book) { 
            return res.status(400).send({
                Message: "Book is no longer available"
            });
        }

        // Generate OTP
        const handoverOTP = crypto
            .randomInt(100000, 1000000)
            .toString();

        const hashedOTP = crypto
            .createHash('sha256')
            .update(handoverOTP)
            .digest('hex');

        // Calculate due date
        const dueDate = new Date(); 

        dueDate.setDate(
            dueDate.getDate() + found.requestedDays
        );

        // Update request
        found.status = "Approved";
        found.approvedDate = new Date();

        await found.save();

        // Create borrowing record
        const borrowing = await borrowingModel.create({
            requestId: found._id,
            bookId: found.bookId,
            lenderId: found.lenderId,
            borrowerId: found.borrowerId,
            requestedDays: found.requestedDays,
            dueDate: dueDate,
            handoverOTP: hashedOTP,
            handoverOTPExpires: new Date(
                Date.now() + 10 * 60 * 1000
            ),
            handoverAttempts: 0,
            status: "Pending Handover"
        });

        return res.status(200).send({
            Message: "Request approved successfully",
            borrowingId: borrowing._id,
            handoverOTP: handoverOTP,
            otpExpiry: "10 minutes"
        });

    }
    catch (err) {

        console.log(err);

        return res.status(500).send({
            Message: "SERVER ERROR"
        });
    }
};

const rejectRequest = async (req, res) => {
    try {
        let id = req.params.id;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).send({
                Message: "Invalid Request ID"
            });
        }

        let found = await requestModel.findById(id);

        if (!found) {
            return res.status(404).send({
                Message: "Request not found"
            });
        }

        // Only lender can reject
        if (found.lenderId.toString() !== req.user.id) {
            return res.status(403).send({
                Message: "Only the lender can reject this request"
            });
        }

        if (found.status !== "Pending") {
            return res.status(400).send({
                Message: "Only pending requests can be rejected"
            });
        }

        let updated = await requestModel.findOneAndUpdate(
            {
                _id: id,
                status: "Pending"
            },
            {
                status: "Rejected",
                rejectedDate: new Date()
            },
            {
                new: true
            }
        );

        if (!updated) {
            return res.status(409).send({
                Message: "Request status has already changed"
            });
        }

        res.status(200).send({
            Message: "Request rejected successfully",
            Request: updated
        });
    }
    catch (err) {
        console.log(err);

        res.status(500).send({
            Message: "SERVER ERROR"
        });
    }
};

const cancelRequest = async (req, res) => {
    try {
        let id = req.params.id;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).send({
                Message: "Invalid Request ID"
            });
        }

        let found = await requestModel.findById(id);

        if (!found) {
            return res.status(404).send({
                Message: "Request not found"
            });
        }

        // Only borrower can cancel
        if (found.borrowerId.toString() !== req.user.id) {
            return res.status(403).send({
                Message: "Only the borrower can cancel this request"
            });
        }

        if (found.status !== "Pending") {
            return res.status(400).send({
                Message: "Only pending requests can be cancelled"
            });
        }

        let updated = await requestModel.findOneAndUpdate(
            {
                _id: id,
                status: "Pending"
            },
            {
                status: "Cancelled"
            },
            {
                new: true
            }
        );

        if (!updated) {
            return res.status(409).send({
                Message: "Request status has already changed"
            });
        }

        res.status(200).send({
            Message: "Request cancelled successfully",
            Request: updated
        });
    }
    catch (err) {
        console.log(err);

        res.status(500).send({
            Message: "SERVER ERROR"
        });
    }
};


module.exports = { sendRequest, getSentRequests, getReceivedRequests, getRequestById, approveRequest, rejectRequest, cancelRequest };