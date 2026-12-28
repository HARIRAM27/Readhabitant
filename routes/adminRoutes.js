const express = require('express');
const adminRouter = express.Router();

const {
    getAllReports,
    updateReportStatus
} = require('../controllers/adminController');

const {normalMiddleware,adminMiddleware} = require('../middlewares/authentication');


adminRouter.use(normalMiddleware);
adminRouter.use(adminMiddleware);

adminRouter.get('/reports', getAllReports);
adminRouter.patch('/reports/:id', updateReportStatus);

module.exports = adminRouter;