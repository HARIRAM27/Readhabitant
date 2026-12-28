const bookModel = require('../models/booksSchema')
const mongoose = require('mongoose')

const getAllBooks = async (req,res) => {
    try
    { 
        let data = await bookModel.find({
            availability:"Available"
        }).populate('ownerId','name profileImage');
        res.send(data);
    }
    catch(err)
    {
        res.status(500).send({"Message":"SERVER ERROR"})
        console.log(err)
    }
}

const getBookById = async (req, res) => {
    try {
        let id = req.params.id;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).send({
                Message: "Invalid Book ID"
            });
        }

        let found = await bookModel.findById(id)
            .populate('ownerId', 'name profileImage');

        if (!found) {
            return res.status(404).send({
                Message: "Book Not Found"
            });
        }

        res.status(200).send(found);
    }
    catch (err) {
        console.log(err);
        res.status(500).send({
            Message: "SERVER ERROR"
        });
    }
};

const addBooks = async (req, res) => {
    try {

        const body = req.body;

        const data = await bookModel.create({

            title: body.title,
            author: body.author,
            description: body.description,
            category: body.category,
            coverImage: body.coverImage,
            condition: body.condition,
            bookType: body.bookType,
            rentalPrice: body.rentalPrice,
            depositAmount: body.depositAmount,
            borrowingDays: body.borrowingDays,

            ownerId: req.user.id
        });

        return res.status(201).send({
            Message: "Book added successfully",
            Book: data
        });

    }
    catch (err) {

        console.log(err);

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

const searchBooks = async (req, res) => {
    try {

        const keyword = req.query.keyword?.trim();

        if (!keyword) {
            return res.status(400).send({
                Message: "Search keyword is required"
            });
        }

        if (keyword.length > 100) {
            return res.status(400).send({
                Message: "Search keyword is too long"
            });
        }

        const safeKeyword = keyword.replace(
            /[.*+?^${}()|[\]\\]/g,
            '\\$&'
        );

        const found = await bookModel.find({
            availability: "Available",
            $or: [
                { title: { $regex: safeKeyword, $options: 'i' } },
                { author: { $regex: safeKeyword, $options: 'i' } }
            ]
        }).populate('ownerId', 'name profileImage');

        return res.status(200).send(found);

    }
    catch (err) {
        console.log(err);

        return res.status(500).send({
            Message: "SERVER ERROR"
        });
    }
};

const getBooksByCategory = async (req, res) => {
    try {
        let category = req.params.category;

        let found = await bookModel.find({
            category: category,
            availability: "Available"
        });

        res.status(200).send(found);
    }
    catch (err) {
        console.log(err);
        res.status(500).send({
            Message: "SERVER ERROR"
        });
    }
};

const getMyBooks = async (req, res) => {
    try {
        let data = await bookModel.find({
            ownerId: req.user.id
        });

        res.status(200).send(data);
    }
    catch (err) {
        console.log(err);
        res.status(500).send({
            Message: "SERVER ERROR"
        });
    }
};

const deleteBooks = async (req, res) => {
    try {
        let id = req.params.id;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).send({
                Message: "Invalid Book ID"
            });
        }

        let found = await bookModel.findById(id);

        if (!found) {
            return res.status(404).send({
                Message: "Book Not Found"
            });
        }

        // Check book ownership
        if (found.ownerId.toString() !== req.user.id) {
            return res.status(403).send({
                Message: "You cannot delete another user's book"
            });
        }

        if (found.availability === "Borrowed") {
            return res.status(400).send({
                Message: "Borrowed books cannot be deleted"
            });
        }

        await bookModel.findByIdAndDelete(id);

        res.status(200).send({
            Message: "Book Deleted Successfully"
        });
    }
    catch (err) {
        console.log(err);
        res.status(500).send({
            Message: "SERVER ERROR"
        });
    }
};

const updateBooks = async (req, res) => {
    try {
        let id = req.params.id;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).send({
                Message: "Invalid Book ID"
            });
        }

        let found = await bookModel.findById(id);

        if (!found) {
            return res.status(404).send({
                Message: "Book Not Found"
            });
        }

        // Check book ownership
        if (found.ownerId.toString() !== req.user.id) {
            return res.status(403).send({
                Message: "You cannot update another user's book"
            });
        }

        if (found.availability === "Borrowed") {
            return res.status(400).send({
                Message: "Borrowed books cannot be updated"
            });
        }

        const allowedFields = [
            'title',
            'author',
            'description',
            'category',
            'coverImage',
            'condition',
            'bookType',
            'rentalPrice',
            'depositAmount',
            'borrowingDays'
        ];

        let updateData = {};

        allowedFields.forEach((field) => {
            if (req.body[field] !== undefined) {
                updateData[field] = req.body[field];
            }
        });

        let upd = await bookModel.findByIdAndUpdate(
            id,
            updateData,
            {
                new: true,
                runValidators: true
            }
        );

        res.status(200).send({
            Message: "Book Updated Successfully",
            Book: upd
        });
    }
    catch (err) {
        console.log(err);

        if (err.name === 'ValidationError') {
            return res.status(400).send({
                Message: err.message
            });
        }

        res.status(500).send({
            Message: "SERVER ERROR"
        });
    }
};




module.exports = {
    getAllBooks,
    getBookById,
    addBooks,
    searchBooks,
    getBooksByCategory,
    getMyBooks,
    deleteBooks,
    updateBooks
};