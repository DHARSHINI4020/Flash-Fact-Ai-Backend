const mongoose = require('mongoose');

// Enum constraints
const sentimentValues = ['positive', 'negative', 'neutral'];
const factCheckValues = ['verified', 'unverified', 'fake', 'misleading', 'pending'];
const categoryValues = ['politics', 'technology', 'business', 'entertainment', 'sports', 'health', 'science', 'other'];

const NewsSchema = new mongoose.Schema({
  title: { 
    type: String, 
    required: [true, 'Title is required'],
    trim: true,
    minlength: [10, 'Title must be at least 10 characters'],
    maxlength: [200, 'Title cannot exceed 200 characters'],
    index: true
  },
  
  content: { 
    type: String, 
    required: [true, 'Content is required'],
    trim: true,
    minlength: [50, 'Content must be at least 50 characters']
  },
  
  summary: { 
    type: String,
    trim: true,
    maxlength: [500, 'Summary cannot exceed 500 characters']
  },
  
  sentiment: { 
    type: String,
    enum: {
      values: sentimentValues,
      message: '{VALUE} is not a valid sentiment'
    },
    lowercase: true
  },
  
  sentimentScore: {
    type: Number,
    min: 0,
    max: 1
  },
  
  videoUrl: { 
    type: String,
    validate: {
      validator: function(v) {
        // Allow both absolute URLs (http/https) and relative paths (/videos/...)
        return !v || /^(https?:\/\/.+|\/videos\/.+)/.test(v);
      },
      message: 'Invalid video URL format'
    }
  },
  
  voiceUrl: { 
    type: String,
    validate: {
      validator: function(v) {
        return !v || /^https?:\/\/.+/.test(v);
      },
      message: 'Invalid voice URL format'
    }
  },
  
  factCheckStatus: { 
    type: String,
    enum: {
      values: factCheckValues,
      message: '{VALUE} is not a valid fact check status'
    },
    default: 'pending',
    lowercase: true,
    index: true
  },
  
  fakeNewsScore: {
    type: Number,
    min: 0,
    max: 1
  },
  
  author: {
    type: String,
    trim: true
  },
  
  source: {
    type: String,
    trim: true
  },
  
  sourceUrl: {
    type: String,
    validate: {
      validator: function(v) {
        return !v || /^https?:\/\/.+/.test(v);
      },
      message: 'Invalid source URL format'
    }
  },
  
  category: {
    type: String,
    enum: categoryValues,
    default: 'other',
    index: true
  },
  
  tags: [{
    type: String,
    trim: true
  }],
  
  viewCount: {
    type: Number,
    default: 0,
    min: 0
  },
  
  publishedAt: { 
    type: Date, 
    default: Date.now,
    index: true
  },
  
  isDeleted: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true, // Adds createdAt and updatedAt
  toJSON: {
    virtuals: true,
    transform: function(doc, ret) {
      delete ret.__v;
      delete ret.isDeleted;
      return ret;
    }
  }
});

// Indexes for performance
NewsSchema.index({ title: 'text', content: 'text' }); // Full-text search
NewsSchema.index({ publishedAt: -1 }); // Sort by date
NewsSchema.index({ createdAt: -1 }); // Sort by creation

// Virtual for excerpt
NewsSchema.virtual('excerpt').get(function() {
  if (!this.content) return '';
  return this.content.substring(0, 150) + (this.content.length > 150 ? '...' : '');
});

// Instance method to increment views
NewsSchema.methods.incrementViews = function() {
  this.viewCount += 1;
  return this.save();
};

// Static method for search
NewsSchema.statics.searchArticles = function(query, options = {}) {
  const { page = 1, limit = 20, category, sentiment } = options;
  const skip = (page - 1) * limit;
  
  const filter = {
    isDeleted: false,
    $text: { $search: query }
  };
  
  if (category) filter.category = category;
  if (sentiment) filter.sentiment = sentiment;
  
  return this.find(filter)
    .sort({ score: { $meta: 'textScore' } })
    .skip(skip)
    .limit(limit);
};

// Pre-save hook
NewsSchema.pre('save', function(next) {
  if (this.isModified('content') && this.content && this.content.length < 50) {
    return next(new Error('Content too short'));
  }
  next();
});

module.exports = mongoose.model('News', NewsSchema);
