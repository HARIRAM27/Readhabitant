const cron = require('node-cron');

const borrowingModel = require('../models/borrowingSchema');

const overdueJob = () => {

    // Execute every minute
    cron.schedule('* * * * *', async () => {

        try {

            const currentDate = new Date();

            const result = await borrowingModel.updateMany(
                {
                    status: "Active",
                    dueDate: { $lt: currentDate }
                },
                {
                    $set: {
                        status: "Overdue"
                    }
                }
            );

            if (result.modifiedCount > 0) {
                console.log(
                    `${result.modifiedCount} borrowing(s) marked as Overdue`
                );
            }

        }
        catch (err) {
            console.log("Overdue Job Error:", err);
        }

    });

};

module.exports = overdueJob;