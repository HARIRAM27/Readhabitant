const express = require('express');

const reviewRouter = express.Router();

const {
    submitReview,
    getUserReviews
} = require('../controllers/reviewController');

const {normalMiddleware} = require('../middlewares/authentication');

reviewRouter.use(normalMiddleware);

reviewRouter.post('/', submitReview);

reviewRouter.get('/user/:userId', getUserReviews);

module.exports = reviewRouter;