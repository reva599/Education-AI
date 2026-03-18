const mongoose = require('mongoose');

const AdminSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    role: { type: String, default: 'admin' },
  },
  {
    collection: 'admins',
    timestamps: true,
  }
);

AdminSchema.index({ email: 1 }, { unique: true });

module.exports = mongoose.model('Admin', AdminSchema);
