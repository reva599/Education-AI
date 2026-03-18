const mongoose = require('mongoose');

const CourseSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    introduction: { type: Object, default: {} },
    content: { type: Array, default: [] },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' },
  },
  {
    collection: 'courses',
    timestamps: true,
  }
);

module.exports = mongoose.model('Course', CourseSchema);
