const express = require('express')

const requestRouter = express.Router()

const {sendRequest,getSentRequests,getReceivedRequests,getRequestById,approveRequest,rejectRequest,cancelRequest} = require('../controllers/requestController')

const {normalMiddleware} = require('../middlewares/authentication')

requestRouter.use(normalMiddleware)

requestRouter.post('/sendRequest', sendRequest)

requestRouter.get('/sent', getSentRequests)
requestRouter.get('/received', getReceivedRequests)
requestRouter.get('/:id', getRequestById)

requestRouter.patch('/approve/:id', approveRequest);
requestRouter.patch('/reject/:id', rejectRequest);
requestRouter.patch('/cancel/:id', cancelRequest);

module.exports = requestRouter;