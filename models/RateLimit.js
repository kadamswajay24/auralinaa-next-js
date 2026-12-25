import mongoose from 'mongoose';

// Shared rate-limit counters, one document per key
// (action:ip:email). resetAt is the window end; the TTL index removes
// expired windows automatically.
const RateLimitSchema = new mongoose.Schema({
  _id: {
    type: String,
    required: true,
  },
  count: {
    type: Number,
    default: 0,
  },
  resetAt: {
    type: Date,
    required: true,
    expires: 0,
  },
});

export default mongoose.models.RateLimit || mongoose.model('RateLimit', RateLimitSchema);
