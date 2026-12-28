const express = require('express')

const userRouter = express.Router();

const {normalMiddleware,adminMiddleware} = require('../middlewares/authentication')

const {register,login,getUsers,getProfile,updateProfile,changePassword} = require('../controllers/userController')

const range = require('../middlewares/rateLimiter')

userRouter.post('/register',range,register)

userRouter.post('/login',range,login)

userRouter.get('/users',normalMiddleware,adminMiddleware,getUsers)

userRouter.get('/user/profile',normalMiddleware,getProfile)

userRouter.put('/user/update-profile',normalMiddleware,updateProfile)

userRouter.patch('/user/change-password', normalMiddleware, changePassword);

module.exports = userRouter;