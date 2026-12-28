const express = require('express');

const reportRouter = express.Router();

const {
    submitReport,
    getMyReport,
    updateReport
} = require('../controllers/reportController');

const {normalMiddleware} = require('../middlewares/authentication');

reportRouter.use(normalMiddleware);

reportRouter.post('/', submitReport);

reportRouter.get('/:id', getMyReport);

reportRouter.patch('/:id', updateReport);

module.exports = reportRouter;