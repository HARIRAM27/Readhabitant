const reportModel = require('../models/reportSchema');

const getAllReports = async (req, res) => {
    try {
        let data = await reportModel.find()
            .populate('reporterId', 'name email')
            .populate('reportedUserId', 'name email')
            .populate({
                path: 'borrowingId',
                populate: {
                    path: 'bookId',
                    select: 'title author'
                }
            })
            .sort({ createdAt: -1 });

        res.status(200).send(data);
    }
    catch (err) {
        res.status(500).send({
            Message: "SERVER ERROR"
        });
        console.log(err);
    }
};

const updateReportStatus = async (req, res) => {
    try {
        let { status } = req.body;

        let allowedStatus = [
            "Pending",
            "Under Review",
            "Resolved",
            "Rejected"
        ];

        if (!allowedStatus.includes(status)) {
            return res.status(400).send({
                Message: "Invalid report status"
            });
        }

        let data = await reportModel.findByIdAndUpdate(
            req.params.id,
            { status: status },
            { returnDocument: 'after', runValidators: true }
        );

        if (!data) {
            return res.status(404).send({
                Message: "Report not found"
            });
        }

        res.status(200).send({
            Message: "Report status updated successfully",
            data: data
        });
    }
    catch (err) {
        res.status(500).send({
            Message: "SERVER ERROR"
        });
        console.log(err);
    }
};

module.exports = {
    getAllReports,
    updateReportStatus
};