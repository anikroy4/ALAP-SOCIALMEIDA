import { toPublicUploadUrl } from '../middleware/upload.js';
import Listing from '../models/Listing.js';

export async function getListings(req, res) {
  const { q = '', category = '' } = req.query;
  const filter = {};

  if (q.trim()) {
    const regex = new RegExp(q.trim(), 'i');
    filter.$or = [{ title: regex }, { description: regex }, { location: regex }];
  }
  if (category && category !== 'All') {
    filter.category = category;
  }

  const listings = await Listing.find(filter)
    .sort({ createdAt: -1 })
    .populate('seller', 'name username avatar location isVerified')
    .limit(50);

  res.json({ listings });
}

export async function createListing(req, res) {
  const {
    title,
    description = '',
    price,
    category = 'Other',
    condition = 'Good',
    location = 'Local pickup',
  } = req.body;

  if (!title?.trim() || price === undefined || Number.isNaN(Number(price))) {
    return res.status(400).json({ message: 'Title and valid price are required' });
  }

  const images = (req.files || []).map((f) => toPublicUploadUrl(f));

  const listing = await Listing.create({
    seller: req.user._id,
    title: title.trim(),
    description: description.trim(),
    price: Math.max(0, Number(price)),
    category,
    condition,
    location: location.trim() || 'Local pickup',
    images: images.length
      ? images
      : ['https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80'],
  });

  const populated = await Listing.findById(listing._id).populate(
    'seller',
    'name username avatar location isVerified'
  );

  res.status(201).json({ listing: populated });
}

export async function updateListingStatus(req, res) {
  const listing = await Listing.findById(req.params.id);
  if (!listing) return res.status(404).json({ message: 'Listing not found' });
  if (listing.seller.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: 'Only the seller can update this listing' });
  }

  listing.status = listing.status === 'available' ? 'sold' : 'available';
  await listing.save();
  const populated = await Listing.findById(listing._id).populate(
    'seller',
    'name username avatar location isVerified'
  );
  res.json({ listing: populated });
}

export async function deleteListing(req, res) {
  const listing = await Listing.findById(req.params.id);
  if (!listing) return res.status(404).json({ message: 'Listing not found' });
  if (listing.seller.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: 'Only the seller can delete this listing' });
  }
  await listing.deleteOne();
  res.json({ message: 'Listing deleted', listingId: req.params.id });
}
