const reportModel = require('../models/reportSchema');
const borrowingModel = require('../models/borrowingSchema');
const mongoose = require('mongoose');

const submitReport = async (req, res) => {

    try {

        const {
            borrowingId,
            reportType,
            description
        } = req.body;

        const reporterId = req.user.id;

        if (!borrowingId || !reportType || !description) {
            return res.status(400).send({
                Message: "All required fields must be provided"
            });
        }

        if (!mongoose.Types.ObjectId.isValid(borrowingId)) {
            return res.status(400).send({
                Message: "Invalid Borrowing ID"
            });
        }

        const borrowing = await borrowingModel.findById(borrowingId);

        if (!borrowing) {
            return res.status(404).send({
                Message: "Borrowing record not found"
            });
        }

        let reportedUserId;

        if (borrowing.borrowerId.toString() === reporterId) {
            reportedUserId = borrowing.lenderId;
        }
        else if (borrowing.lenderId.toString() === reporterId) {
            reportedUserId = borrowing.borrowerId;
        }
        else {
            return res.status(403).send({
                Message: "You are not part of this borrowing"
            });
        }

        const report = await reportModel.create({

            reporterId,
            borrowingId,
            reportedUserId,
            reportType,
            description

        });

        return res.status(201).send({
            Message: "Report submitted successfully",
            Data: report
        });

    }
    catch (err) {

        console.log(err);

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

const getMyReport = async (req, res) => {

    try {

        const id = req.params.id;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).send({
                Message: "Invalid Report ID"
            });
        }

        const report = await reportModel.findOne({
            _id: id,
            reporterId: req.user.id
        })
        .populate('borrowingId', 'bookId status')
        .populate('reportedUserId', 'name profileImage');

        if (!report) {
            return res.status(404).send({
                Message: "Report not found"
            });
        }

        return res.status(200).send({
            Message: "Report fetched successfully",
            Data: report
        });

    }
    catch (err) {

        console.log(err);

        return res.status(500).send({
            Message: "SERVER ERROR"
        });
    }
};

const updateReport = async (req, res) => {

    try {

        const id = req.params.id;
        const { followUp } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).send({
                Message: "Invalid Report ID"
            });
        }

        if (!followUp || !followUp.trim()) {
            return res.status(400).send({
                Message: "Follow-up information is required"
            });
        }

        const report = await reportModel.findOne({
            _id: id,
            reporterId: req.user.id
        });

        if (!report) {
            return res.status(404).send({
                Message: "Report not found"
            });
        }

        if (report.status === "Resolved" || report.status === "Rejected") {
            return res.status(400).send({
                Message: "Closed reports cannot be updated"
            });
        }

        report.followUp = followUp.trim();

        await report.save();

        return res.status(200).send({
            Message: "Report updated successfully",
            Data: report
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
    submitReport,
    getMyReport,
    updateReport
};