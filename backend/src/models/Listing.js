import mongoose from 'mongoose';

const listingSchema = new mongoose.Schema(
  {
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Listing title is required'],
      trim: true,
      maxlength: 120,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: '',
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: 0,
    },
    currency: {
      type: String,
      default: 'USD',
    },
    category: {
      type: String,
      enum: ['Electronics', 'Furniture', 'Books', 'Vehicles', 'Fashion', 'Home & Garden', 'Other'],
      default: 'Other',
    },
    condition: {
      type: String,
      enum: ['New', 'Like New', 'Good', 'Fair'],
      default: 'Good',
    },
    location: {
      type: String,
      trim: true,
      maxlength: 120,
      default: 'Local pickup',
    },
    images: [{ type: String }],
    status: {
      type: String,
      enum: ['available', 'sold'],
      default: 'available',
    },
  },
  { timestamps: true }
);

listingSchema.index({ title: 'text', description: 'text', location: 'text', category: 'text' });
listingSchema.index({ category: 1, createdAt: -1 });
listingSchema.index({ status: 1, createdAt: -1 });

const Listing = mongoose.model('Listing', listingSchema);
export default Listing;
