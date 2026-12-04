import mongoose from 'mongoose';

const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Event title is required'],
      trim: true,
      maxlength: 120,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: '',
    },
    category: {
      type: String,
      trim: true,
      default: 'Social',
    },
    coverPhoto: {
      type: String,
      default: '',
    },
    startsAt: {
      type: Date,
      required: [true, 'Start date and time are required'],
      index: true,
    },
    endsAt: {
      type: Date,
      default: null,
    },
    location: {
      type: String,
      trim: true,
      maxlength: 160,
      default: '',
    },
    isOnline: {
      type: Boolean,
      default: false,
    },
    host: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    going: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    interested: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true }
);

eventSchema.index({ title: 'text', description: 'text', location: 'text' });

const Event = mongoose.model('Event', eventSchema);
export default Event;
