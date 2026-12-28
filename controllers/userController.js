const userModel = require('../models/userSchema');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const register = async (req, res) => {
    try {

        const userDetails = req.body;

        const { name, age, email, password, phone } = userDetails;

        if (!name || !age || !email || !password || !phone) {
            return res.status(400).send({
                Message: "All required fields must be provided"
            });
        }

        if (password.length < 8) {
            return res.status(400).send({
                Message: "Password must contain at least 8 characters"
            });
        }

        const existingUser = await userModel.findOne({
            $or: [
                { email: email },
                { phone: phone }
            ]
        });

        if (existingUser) {
            return res.status(409).send({
                Message: "Email or phone number already exists"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const data = await userModel.create({
            name,
            age,
            email,
            phone,
            password: hashedPassword,
            role: "user"
        });

        return res.status(201).send({
            Message: "User created successfully"
        });

    }
    catch (err) {

        console.log(err);

        if (err.code === 11000) {
            return res.status(409).send({
                Message: "Email or phone number already exists"
            });
        }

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

const login = async (req, res) => {

    try {

        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).send({
                Message: "Email and password are required"
            });
        }

        const found = await userModel.findOne({
            email: email
        });

        if (!found) {
            return res.status(401).send({
                Message: "Invalid email or password"
            });
        }

        const isMatch = await bcrypt.compare(
            password,
            found.password
        );

        if (!isMatch) {
            return res.status(401).send({
                Message: "Invalid email or password"
            });
        }

        const token = jwt.sign(
            {
                id: found._id,
                email: found.email,
                role: found.role
            },
            process.env.secret_key,
            {
                expiresIn: '1d'
            }
        );

        return res.status(200).send({
            Message: "User login successful",
            Token: token
        });

    }
    catch (err) {

        console.log(err);

        return res.status(500).send({
            Message: "SERVER ERROR"
        });
    }
};

const getUsers = async (req, res) => {

    try {

        const data = await userModel.find()
            .select('-password');

        return res.status(200).send(data);

    }
    catch (err) {

        console.log(err);

        return res.status(500).send({
            Message: "SERVER ERROR"
        });
    }
};

const getProfile = async (req, res) => {
    try {

        // Get logged-in user's ID from JWT
        const userId = req.user.id;

        const user = await userModel.findById(userId)
            .select('-password');

        if (!user) {
            return res.status(404).send({
                Message: "User not found"
            });
        }

        return res.status(200).send({
            Message: "Profile fetched successfully",
            Data: user
        });

    }
    catch (err) {
        console.log(err);

        return res.status(500).send({
            Message: "SERVER ERROR"
        });
    }
};

const updateProfile = async (req, res) => {
    try {

        const userId = req.user.id;

        const { name, age, phone, profileImage } = req.body;

        // Fields allowed to update
        const updateData = {};

        if (name !== undefined) {
            updateData.name = name;
        }

        if (age !== undefined) {
            updateData.age = age;
        }

        if (phone !== undefined) {
            updateData.phone = phone;
        }

        if (profileImage !== undefined) {
            updateData.profileImage = profileImage;
        }

        if (Object.keys(updateData).length === 0) {
            return res.status(400).send({
                Message: "No valid fields provided for update"
            });
        }

        const updatedUser = await userModel.findByIdAndUpdate(
            userId,
            { $set: updateData },
            {
                returnDocument: 'after',
                runValidators: true
            }
        ).select('-password');

        if (!updatedUser) {
            return res.status(404).send({
                Message: "User not found"
            });
        }

        return res.status(200).send({
            Message: "Profile updated successfully",
            Data: updatedUser
        });

    }
    catch (err) {

        console.log(err);

        // Duplicate phone number
        if (err.code === 11000) {
            return res.status(409).send({
                Message: "Phone number already exists"
            });
        }

        // Schema validation errors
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

const changePassword = async (req, res) => {
    try {

        const userId = req.user.id;

        const {
            currentPassword,
            newPassword,
            confirmPassword
        } = req.body;

        // Check required fields
        if (!currentPassword || !newPassword || !confirmPassword) {
            return res.status(400).send({
                Message: "All password fields are required"
            });
        }

        // Check new password length
        if (newPassword.length < 8) {
            return res.status(400).send({
                Message: "New password must contain at least 8 characters"
            });
        }

        // Check password confirmation
        if (newPassword !== confirmPassword) {
            return res.status(400).send({
                Message: "New password and confirm password do not match"
            });
        }

        // Get user from database
        const user = await userModel.findById(userId);

        if (!user) {
            return res.status(404).send({
                Message: "User not found"
            });
        }

        // Verify current password
        const isMatch = await bcrypt.compare(
            currentPassword,
            user.password
        );

        if (!isMatch) {
            return res.status(401).send({
                Message: "Current password is incorrect"
            });
        }

        // Prevent using the same password
        if (currentPassword === newPassword) {
            return res.status(400).send({
                Message: "New password must be different from current password"
            });
        }

        // Hash new password
        const hashedPassword = await bcrypt.hash(newPassword, 10);

        user.password = hashedPassword;

        await user.save();

        return res.status(200).send({
            Message: "Password changed successfully"
        });

    }
    catch (err) {
        console.log(err);

        return res.status(500).send({
            Message: "SERVER ERROR"
        });
    }
};

module.exports = {register,login,getUsers,getProfile,updateProfile,changePassword};