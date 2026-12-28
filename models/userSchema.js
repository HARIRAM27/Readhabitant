const mongoose = require('mongoose');

const userSchema = mongoose.Schema({
    name: {
        type: String,
        required: [true, "Name is required"],
        minlength: [3, "Minimum 3 characters required"]
    },

    age: {
        type: Number,
        required: [true, "Age is required"],
        min: [16, "Age must be at least 16"] 
    },

    email: {
        type: String,
        required: [true, "Email is required"],
        unique: true,
        lowercase: true
    },

    password: {
        type: String,
        required: [true, "Password is required"],
        minlength: [8, "Minimum password length is 8"]
    },

    phone: {
        type: String,
        required: [true, "Phone number is required"],
        unique: true,
        minlength: [10, "Phone number must contain at least 10 digits"],
        maxlength: [10, "Phone number cannot exceed 10 characters"]
    },

    profileImage: {
        type: String,
        default: "default-profile.png"
    },

    role:
    {
        type:String,
        required:[true,"Role is required"],
        enum:["user","admin"],
        default:"user"
    }

}, { timestamps: true });

const userModel = mongoose.model('Users', userSchema);

module.exports = userModel;