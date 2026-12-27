const mongoose = require('mongoose');
const { default: passportLocalMongoose } = require('passport-local-mongoose');

const { Schema } = mongoose;

const userSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    location: { type: String, required: true, trim: true },
    isAdmin: { type: Boolean, default: false },
    cart: [
      {
        _id: false,
        book: { type: Schema.Types.ObjectId, ref: 'Book', required: true },
        quantity: { type: Number, required: true, min: 1, default: 1 },
      },
    ],
  },
  { timestamps: true },
);

// Adds username, hash and salt, plus register() and the Passport helpers.
userSchema.plugin(passportLocalMongoose);

module.exports = mongoose.model('User', userSchema);
