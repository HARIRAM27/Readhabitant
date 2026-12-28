const express = require('express');

const bookRouter = express.Router();

const {normalMiddleware} = require('../middlewares/authentication')

const {getAllBooks,getBookById,addBooks,searchBooks,getBooksByCategory,getMyBooks,deleteBooks,updateBooks} = require('../controllers/bookController')

bookRouter.get('/showBooks',normalMiddleware,getAllBooks)

bookRouter.post('/addBooks',normalMiddleware,addBooks)

bookRouter.get('/showBooks/:id',normalMiddleware,getBookById)

bookRouter.get('/showBooksByCategory/:category',normalMiddleware,getBooksByCategory)

bookRouter.get('/showMyBooks',normalMiddleware,getMyBooks)

bookRouter.get('/searchBooks',normalMiddleware,searchBooks)

bookRouter.delete('/deleteBooks/:id',normalMiddleware,deleteBooks)

bookRouter.patch('/updateBooks/:id',normalMiddleware,updateBooks)

module.exports = bookRouter;
