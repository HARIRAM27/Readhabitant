const paymentModel = require('../models/paymentSchema');
const borrowingModel = require('../models/borrowingSchema');
const mongoose = require('mongoose');
const crypto = require('crypto');

const verifyHandover = async (req, res) => {

    try {

        const { id } = req.params;
        const { otp } = req.body;

        // Validate borrowing ID
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).send({
                Message: "Invalid Borrowing ID"
            });
        }

        // Validate OTP input
        if (!otp || !/^\d{6}$/.test(otp)) {
            return res.status(400).send({
                Message: "Enter a valid 6-digit OTP"
            });
        }

        const borrowing = await borrowingModel
            .findById(id)
            .select('+handoverOTP +handoverOTPExpires +handoverAttempts');

        if (!borrowing) {
            return res.status(404).send({
                Message: "Borrowing record not found"
            });
        }

        // Check lender ownership
        if (borrowing.lenderId.toString() !== req.user.id) {
            return res.status(403).send({
                Message: "Only the lender can verify handover"
            });
        }

        // Check borrowing status
        if (borrowing.status !== "Pending Handover") {
            return res.status(400).send({
                Message: "Handover is already completed or unavailable"
            });
        }

        // PAYMENT VERIFICATION
        const book = await mongoose.model('Book').findById(
            borrowing.bookId
        );

        if (!book) {
            return res.status(404).send({
                Message: "Book not found"
            });
        }

        let paymentType;

        if (book.bookType === 'Rented') {
            paymentType = 'Rental';
        }
        else if (book.bookType === 'Free with Deposit') {
            paymentType = 'Deposit';
        }
        else {
            return res.status(400).send({
                Message: "Invalid book payment type"
            });
        }

        const payment = await paymentModel.findOne({
            borrowingId: borrowing._id,
            userId: borrowing.borrowerId,
            paymentType: paymentType,
            paymentStatus: 'Success'
        });

        if (!payment) {
            return res.status(400).send({
                Message: "Successful payment is required before handover",
                RequiredPayment: paymentType
            });
        }

        // Check maximum attempts
        if (borrowing.handoverAttempts >= 5) {
            return res.status(429).send({
                Message: "Maximum OTP attempts exceeded"
            });
        }

        // Check OTP expiry
        if (
            !borrowing.handoverOTPExpires ||
            borrowing.handoverOTPExpires <= new Date()
        ) {
            return res.status(400).send({
                Message: "Handover OTP has expired"
            });
        }

        // Validate stored OTP hash
        if (
            !borrowing.handoverOTP ||
            !/^[a-f0-9]{64}$/i.test(borrowing.handoverOTP)
        ) {
            return res.status(400).send({
                Message: "Handover OTP is unavailable"
            });
        }

        // Hash entered OTP
        const hashedOTP = crypto
            .createHash('sha256')
            .update(otp)
            .digest('hex');

        // Compare OTP hashes
        const storedHash = Buffer.from(
            borrowing.handoverOTP,
            'hex'
        );

        const enteredHash = Buffer.from(
            hashedOTP,
            'hex'
        );

        const isValid = crypto.timingSafeEqual(
            storedHash,
            enteredHash
        );

        // Incorrect OTP
        if (!isValid) {

            borrowing.handoverAttempts += 1;

            await borrowing.save();

            return res.status(400).send({
                Message: "Incorrect OTP",
                AttemptsRemaining:
                    5 - borrowing.handoverAttempts
            });
        }

        // Successful verification
        borrowing.handoverConfirmed = true;
        borrowing.startDate = new Date();

        borrowing.dueDate = new Date(
            borrowing.startDate.getTime() +
            borrowing.requestedDays * 24 * 60 * 60 * 1000
        );

        borrowing.status = "Active";

        // Clear OTP information
        borrowing.handoverOTP = null;
        borrowing.handoverOTPExpires = null;
        borrowing.handoverAttempts = 0;

        await borrowing.save();

        return res.status(200).send({
            Message: "Book handover successfully confirmed",
            PaymentStatus: payment.paymentStatus,
            PaymentType: payment.paymentType,
            Status: borrowing.status,
            StartDate: borrowing.startDate,
            DueDate: borrowing.dueDate
        });

    }
    catch (err) {

        console.log(err);

        return res.status(500).send({
            Message: "SERVER ERROR"
        });
    }
};

const resendHandoverOTP = async (req, res) => {

    try {

        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).send({
                Message: "Invalid Borrowing ID"
            });
        }

        const borrowing = await borrowingModel
            .findById(id)
            .select('+handoverOTP +handoverOTPExpires +handoverAttempts +handoverOTPResendCount +handoverOTPLastSentAt');

        if (!borrowing) {
            return res.status(404).send({
                Message: "Borrowing record not found"
            });
        }

        // Only borrower can request a new OTP
        if (borrowing.borrowerId.toString() !== req.user.id) {
            return res.status(403).send({
                Message: "Only the borrower can request a new OTP"
            });
        }

        // Check borrowing status
        if (borrowing.status !== "Pending Handover") {
            return res.status(400).send({
                Message: "Handover OTP is not applicable"
            });
        }

        // Check maximum resends
        if (borrowing.handoverOTPResendCount >= 3) {
            return res.status(429).send({
                Message: "Maximum OTP resend limit reached"
            });
        }

        // Check resend cooldown
        if (borrowing.handoverOTPLastSentAt) {

            const elapsed =
                Date.now() - borrowing.handoverOTPLastSentAt.getTime();

            if (elapsed < 60 * 1000) {
                return res.status(429).send({
                    Message: "Please wait before requesting another OTP"
                });
            }
        }

        // Generate new OTP
        const newOTP = crypto
            .randomInt(100000, 1000000)
            .toString();

        // Hash new OTP
        const hashedOTP = crypto
            .createHash('sha256')
            .update(newOTP)
            .digest('hex');

        // Replace old OTP
        borrowing.handoverOTP = hashedOTP;

        borrowing.handoverOTPExpires =
            new Date(Date.now() + 10 * 60 * 1000);

        borrowing.handoverAttempts = 0;

        borrowing.handoverOTPResendCount += 1;

        borrowing.handoverOTPLastSentAt = new Date();

        await borrowing.save();

        return res.status(200).send({
            Message: "New handover OTP generated successfully",

            // Development testing only.
            // In production, send this OTP privately to the borrower.
            handoverOTP: newOTP,

            otpExpiry: "10 minutes",

            remainingResends:
                3 - borrowing.handoverOTPResendCount
        });

    }
    catch (err) {

        console.log(err);

        return res.status(500).send({
            Message: "SERVER ERROR"
        });
    }
};

const getActiveBorrowings = async (req, res) => {
    try {

        const borrowings = await borrowingModel.find({
            $or: [
                { lenderId: req.user.id },
                { borrowerId: req.user.id }
            ],

            status: {
                $in: [
                    "Pending Handover",
                    "Active",
                    "Return Requested",
                    "Overdue"
                ]
            }

        })
        .populate('bookId', 'title author coverImage category')
        .populate('lenderId', 'name profileImage')
        .populate('borrowerId', 'name profileImage')
        .sort({ createdAt: -1 });

        return res.status(200).send({
            Message: "Active borrowings fetched successfully",
            Count: borrowings.length,
            Data: borrowings
        });

    }
    catch (err) {
        console.log(err);
        return res.status(500).send({
            Message: "SERVER ERROR"
        });
    }
};

const getBorrowingHistory = async (req, res) => {
    try {

        const borrowings = await borrowingModel.find({
            $or: [
                { lenderId: req.user.id },
                { borrowerId: req.user.id }
            ],
            status: "Completed"
        })
        .populate('bookId', 'title author coverImage category')
        .populate('lenderId', 'name profileImage')
        .populate('borrowerId', 'name profileImage')
        .sort({ updatedAt: -1 });

        return res.status(200).send({
            Message: "Borrowing history fetched successfully",
            Count: borrowings.length,
            Data: borrowings
        });

    }
    catch (err) {
        console.log(err);
        return res.status(500).send({
            Message: "SERVER ERROR"
        });
    }
};

const getBorrowingById = async (req, res) => {
    try {

        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).send({
                Message: "Invalid Borrowing ID"
            });
        }

        const borrowing = await borrowingModel.findById(id)
            .populate('bookId', 'title author description coverImage category condition')
            .populate('lenderId', 'name email phone profileImage')
            .populate('borrowerId', 'name email phone profileImage');

        if (!borrowing) {
            return res.status(404).send({
                Message: "Borrowing record not found"
            });
        }

        const isLender = borrowing.lenderId._id.toString() === req.user.id;
        const isBorrower = borrowing.borrowerId._id.toString() === req.user.id;

        if (!isLender && !isBorrower) {
            return res.status(403).send({
                Message: "You are not authorized to view this borrowing"
            });
        }

        return res.status(200).send({
            Message: "Borrowing details fetched successfully",
            Data: borrowing
        });

    }
    catch (err) {
        console.log(err);
        return res.status(500).send({
            Message: "SERVER ERROR"
        });
    }
};

const requestReturn = async (req, res) => {
    try {

        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).send({
                Message: "Invalid Borrowing ID"
            });
        }

        const borrowing = await borrowingModel.findById(id);

        if (!borrowing) {
            return res.status(404).send({
                Message: "Borrowing record not found"
            });
        }

        // Only borrower can request return
        if (borrowing.borrowerId.toString() !== req.user.id) {
            return res.status(403).send({
                Message: "Only borrower can request return"
            });
        }

        // Check borrowing status
        if (!["Active", "Overdue"].includes(borrowing.status)) {
            return res.status(400).send({
                Message: "Return request is not allowed"
            });
        }

        // Generate 6-digit OTP
        const returnOTP = crypto.randomInt(100000, 1000000).toString();

        // Hash OTP
        const hashedOTP = crypto
            .createHash('sha256')
            .update(returnOTP)
            .digest('hex');

        borrowing.returnOTP = hashedOTP;
        borrowing.returnOTPExpires = new Date(Date.now() + 10 * 60 * 1000);

        borrowing.returnOTPAttempts = 0;
        borrowing.returnOTPResendCount = 0;
        borrowing.returnOTPLastSentAt = new Date();

        borrowing.returnRequestedAt = new Date();
        borrowing.status = "Return Requested";

        await borrowing.save();

        return res.status(200).send({
            Message: "Return requested successfully",

            BorrowingId: borrowing._id,

            returnOTP: returnOTP, // Development only

            OTPExpiry: "10 minutes",

            Status: borrowing.status
        });

    }
    catch (err) {
        console.log(err);

        return res.status(500).send({
            Message: "SERVER ERROR"
        });
    }
};

const verifyReturn = async (req, res) => {
    try {

        const { id } = req.params;
        const { otp } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).send({
                Message: "Invalid Borrowing ID"
            });
        }

        if (!otp || !/^\d{6}$/.test(otp)) {
            return res.status(400).send({
                Message: "Enter a valid 6-digit OTP"
            });
        }

        const borrowing = await borrowingModel.findById(id)
            .select(
                '+returnOTP +returnOTPExpires +returnOTPAttempts'
            );

        if (!borrowing) {
            return res.status(404).send({
                Message: "Borrowing record not found"
            });
        }

        // Only lender can verify return
        if (borrowing.lenderId.toString() !== req.user.id) {
            return res.status(403).send({
                Message: "Only lender can verify return"
            });
        }

        if (borrowing.status !== "Return Requested") {
            return res.status(400).send({
                Message: "No pending return request"
            });
        }

        // Maximum 5 attempts
        if (borrowing.returnOTPAttempts >= 5) {
            return res.status(429).send({
                Message: "Maximum OTP attempts exceeded"
            });
        }

        // Check expiry
        if (
            !borrowing.returnOTPExpires ||
            borrowing.returnOTPExpires <= new Date()
        ) {
            return res.status(400).send({
                Message: "Return OTP has expired"
            });
        }

        if (!borrowing.returnOTP ||
            !/^[a-f0-9]{64}$/i.test(borrowing.returnOTP)) {
            return res.status(400).send({
                Message: "Return OTP is unavailable. Request a new OTP."
            });
        }

        // Hash entered OTP
        const hashedOTP = crypto
            .createHash('sha256')
            .update(otp)
            .digest('hex');

        const storedHash = Buffer.from(borrowing.returnOTP, 'hex');
        const enteredHash = Buffer.from(hashedOTP, 'hex');

        const isValid = crypto.timingSafeEqual(
            storedHash,
            enteredHash
        );

        // Incorrect OTP
        if (!isValid) {

            borrowing.returnOTPAttempts += 1;

            await borrowing.save();

            return res.status(400).send({
                Message: "Incorrect OTP",
                AttemptsRemaining: 5 - borrowing.returnOTPAttempts
            });
        }

        // Update book availability
        const book = await mongoose.model('Book').findOneAndUpdate(
            {
                _id: borrowing.bookId,
                availability: "Borrowed"
            },
            {
                availability: "Available"
            },
            {
                returnDocument: 'after'
            }
        );

        if (!book) {
            return res.status(409).send({
                Message: "Book availability could not be updated"
            });
        }

        // Complete return
        borrowing.returnConfirmed = true;
        borrowing.returnConfirmedAt = new Date();
        borrowing.returnDate = new Date();

        borrowing.status = "Completed";

        // Clear OTP
        borrowing.returnOTP = null;
        borrowing.returnOTPExpires = null;
        borrowing.returnOTPAttempts = 0;

        await borrowing.save();

        // Refund security deposit
        const depositPayment = await paymentModel.findOne({
            borrowingId: borrowing._id,
            userId: borrowing.borrowerId,
            paymentType: 'Deposit',
            paymentStatus: 'Success'
        });

        if (depositPayment) {

            depositPayment.paymentStatus = 'Refunded';

            await depositPayment.save();

        }

        return res.status(200).send({
            Message: "Book return successfully verified",

            Status: borrowing.status,

            ReturnDate: borrowing.returnDate,

            BookAvailability: book.availability
        });

    }
    catch (err) {
        console.log(err);

        return res.status(500).send({
            Message: "SERVER ERROR"
        });
    }
};

const confirmReturn = async (req, res) => {
    try {

        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).send({
                Message: "Invalid Borrowing ID"
            });
        }

        const borrowing = await borrowingModel.findById(id);

        if (!borrowing) {
            return res.status(404).send({
                Message: "Borrowing record not found"
            });
        }

        if (borrowing.lenderId.toString() !== req.user.id) {
            return res.status(403).send({
                Message: "Only the lender can confirm the return"
            });
        }

        if (borrowing.status !== "Return Requested") {
            return res.status(400).send({
                Message: "No pending return request found"
            });
        }

        // Make the book available again
        const book = await mongoose.model('Book').findOneAndUpdate(
            {
                _id: borrowing.bookId,
                availability: "Borrowed"
            },
            {
                availability: "Available"
            },
            {
                returnDocument: 'after'
            }
        );

        if (!book) {
            return res.status(409).send({
                Message: "Book availability could not be updated"
            });
        }

        borrowing.returnConfirmed = true;
        borrowing.returnConfirmedAt = new Date();
        borrowing.returnDate = new Date();
        borrowing.status = "Completed";

        await borrowing.save();

        return res.status(200).send({
            Message: "Book return confirmed successfully",
            Status: borrowing.status,
            ReturnDate: borrowing.returnDate,
            BookAvailability: book.availability
        });

    }
    catch (err) {
        console.log(err);
        return res.status(500).send({
            Message: "SERVER ERROR"
        });
    }
};

const resendReturnOTP = async (req, res) => {
    try {

        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).send({
                Message: "Invalid Borrowing ID"
            });
        }

        const borrowing = await borrowingModel.findById(id)
            .select(
                '+returnOTP ' +
                '+returnOTPExpires ' +
                '+returnOTPAttempts ' +
                '+returnOTPResendCount ' +
                '+returnOTPLastSentAt'
            );

        if (!borrowing) {
            return res.status(404).send({
                Message: "Borrowing record not found"
            });
        }

        // Only borrower can resend OTP
        if (borrowing.borrowerId.toString() !== req.user.id) {
            return res.status(403).send({
                Message: "Only borrower can resend return OTP"
            });
        }

        // Check borrowing status
        if (borrowing.status !== "Return Requested") {
            return res.status(400).send({
                Message: "Return OTP is not available"
            });
        }

        // Maximum 3 resends
        if (borrowing.returnOTPResendCount >= 3) {
            return res.status(429).send({
                Message: "Maximum OTP resend limit exceeded"
            });
        }

        // 60-second cooldown
        if (borrowing.returnOTPLastSentAt) {

            const timeDifference =
                Date.now() - borrowing.returnOTPLastSentAt.getTime();

            const cooldown = 60 * 1000;

            if (timeDifference < cooldown) {
                return res.status(429).send({
                    Message: "Please wait before requesting another OTP",
                    WaitSeconds: Math.ceil(
                        (cooldown - timeDifference) / 1000
                    )
                });
            }
        }

        // Generate new OTP
        const returnOTP = crypto
            .randomInt(100000, 1000000)
            .toString();

        // Hash OTP
        const hashedOTP = crypto
            .createHash('sha256')
            .update(returnOTP)
            .digest('hex');

        borrowing.returnOTP = hashedOTP;

        borrowing.returnOTPExpires =
            new Date(Date.now() + 10 * 60 * 1000);

        borrowing.returnOTPAttempts = 0;

        borrowing.returnOTPResendCount += 1;

        borrowing.returnOTPLastSentAt = new Date();

        await borrowing.save();

        return res.status(200).send({
            Message: "Return OTP resent successfully",

            BorrowingId: borrowing._id,

            returnOTP: returnOTP, // Development only

            OTPExpiry: "10 minutes",

            RemainingResends:
                3 - borrowing.returnOTPResendCount
        });

    }
    catch (err) {
        console.log(err);

        return res.status(500).send({
            Message: "SERVER ERROR"
        });
    }
};

module.exports = {verifyHandover, resendHandoverOTP, getActiveBorrowings, getBorrowingHistory, getBorrowingById, requestReturn, confirmReturn, verifyReturn, resendReturnOTP};