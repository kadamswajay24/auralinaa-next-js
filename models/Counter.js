import mongoose from 'mongoose';

// Atomic counters (findOneAndUpdate with $inc) for sequential, human-facing
// identifiers such as order numbers. Gaps after failed orders are acceptable.
const CounterSchema = new mongoose.Schema({
  _id: {
    type: String,
    required: true,
  },
  seq: {
    type: Number,
    default: 0,
  },
});

export default mongoose.models.Counter || mongoose.model('Counter', CounterSchema);
