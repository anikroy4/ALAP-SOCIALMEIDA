import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [80, 'Name cannot exceed 80 characters'],
    },
    username: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    email: {
      type: String,
      required: [true, 'Email address is required'],
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    password: {
      type: String,
      minlength: [6, 'Password must be at least 6 characters'],
      select: false,
    },
    authProvider: {
      type: String,
      enum: ['local', 'google'],
      default: 'local',
    },
    googleId: {
      type: String,
      sparse: true,
      index: true,
    },
    avatar: {
      type: String,
      default: '',
    },
    coverPhoto: {
      type: String,
      default: '',
    },
    bio: {
      type: String,
      maxlength: [300, 'Bio cannot exceed 300 characters'],
      default: '',
    },
    work: { type: String, maxlength: 120, default: '' },
    education: { type: String, maxlength: 120, default: '' },
    location: { type: String, maxlength: 120, default: '' },
    hometown: { type: String, maxlength: 120, default: '' },
    website: { type: String, maxlength: 200, default: '' },
    relationship: {
      type: String,
      enum: ['', 'Single', 'In a relationship', 'Engaged', 'Married', "It's complicated"],
      default: '',
    },
    birthday: {
      type: Date,
      default: null,
    },
    gender: {
      type: String,
      enum: ['', 'Female', 'Male', 'Non-binary', 'Prefer not to say'],
      default: '',
    },
    pinnedPost: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Post',
      default: null,
    },
    hiddenPosts: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Post' }],
    isVerified: {
      type: Boolean,
      default: false,
    },
    emailVerifyTokenHash: { type: String, select: false },
    emailVerifyOtpHash: { type: String, select: false },
    emailVerifyExpires: { type: Date, select: false },
    resetPasswordTokenHash: { type: String, select: false },
    resetPasswordExpires: { type: Date, select: false },
    refreshTokenHash: { type: String, select: false },
    friends: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    friendRequestsReceived: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    friendRequestsSent: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    followers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    following: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    savedPosts: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Post' }],
    blockedUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    privacy: {
      defaultPostAudience: {
        type: String,
        enum: ['public', 'friends', 'only_me'],
        default: 'public',
      },
      profileVisibility: {
        type: String,
        enum: ['public', 'friends'],
        default: 'public',
      },
      whoCanSendRequests: {
        type: String,
        enum: ['everyone', 'friends_of_friends'],
        default: 'everyone',
      },
      whoCanMessageMe: {
        type: String,
        enum: ['everyone', 'friends'],
        default: 'everyone',
      },
      showOnlineStatus: {
        type: Boolean,
        default: true,
      },
      showReadReceipts: {
        type: Boolean,
        default: true,
      },
      allowTagging: {
        type: Boolean,
        default: true,
      },
      searchableByEmail: {
        type: Boolean,
        default: true,
      },
    },
    notificationSettings: {
      reactions: { type: Boolean, default: true },
      comments: { type: Boolean, default: true },
      friendRequests: { type: Boolean, default: true },
      followers: { type: Boolean, default: true },
      mentions: { type: Boolean, default: true },
      events: { type: Boolean, default: true },
      emailDigest: { type: Boolean, default: false },
    },
    preferences: {
      accentColor: {
        type: String,
        enum: ['cobalt', 'indigo', 'emerald', 'rose', 'amber', 'ink'],
        default: 'cobalt',
      },
      density: {
        type: String,
        enum: ['comfortable', 'compact'],
        default: 'comfortable',
      },
      autoplayVideos: {
        type: Boolean,
        default: true,
      },
      language: {
        type: String,
        default: 'English',
      },
    },
    lastActiveAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password') || !this.password) return next();
  const salt = await bcrypt.genSalt(11);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = async function comparePassword(candidate) {
  if (!this.password) return false;
  return bcrypt.compare(candidate, this.password);
};

userSchema.methods.toSafeProfile = function toSafeProfile() {
  return {
    _id: this._id,
    name: this.name,
    username: this.username,
    email: this.email,
    authProvider: this.authProvider,
    avatar: this.avatar,
    coverPhoto: this.coverPhoto,
    bio: this.bio,
    work: this.work,
    education: this.education,
    location: this.location,
    hometown: this.hometown,
    website: this.website,
    relationship: this.relationship,
    birthday: this.birthday,
    gender: this.gender,
    pinnedPost: this.pinnedPost,
    isVerified: this.isVerified,
    friends: this.friends,
    friendRequestsReceived: this.friendRequestsReceived,
    friendRequestsSent: this.friendRequestsSent,
    followers: this.followers,
    following: this.following,
    savedPosts: this.savedPosts,
    blockedUsers: this.blockedUsers,
    privacy: this.privacy,
    notificationSettings: this.notificationSettings,
    preferences: this.preferences,
    lastActiveAt: this.lastActiveAt,
    createdAt: this.createdAt,
  };
};

userSchema.index({ name: 'text', username: 'text', bio: 'text', location: 'text' });
userSchema.index({ lastActiveAt: -1 });

const User = mongoose.model('User', userSchema);
export default User;
