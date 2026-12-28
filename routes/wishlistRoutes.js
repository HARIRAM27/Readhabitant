const express = require('express');

const wishlistRouter = express.Router();

const {
    getWishlist,
    addToWishlist,
    removeFromWishlist
} = require('../controllers/wishlistController');

const {normalMiddleware} = require('../middlewares/authentication');

wishlistRouter.use(normalMiddleware);

wishlistRouter.get('/', getWishlist);

wishlistRouter.post('/:bookId', addToWishlist);

wishlistRouter.delete('/:bookId', removeFromWishlist);

module.exports = wishlistRouter;