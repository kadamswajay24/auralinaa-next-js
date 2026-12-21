import mongoose from 'mongoose';

const OrderItemSchema = new mongoose.Schema({
  product: {
    type: String,
    required: [true, 'Please provide a product id'],
  },
  name: {
    type: String,
    required: [true, 'Please provide a product name'],
  },
  price: {
    type: Number,
    required: [true, 'Please provide a price'],
    min: 0,
  },
  quantity: {
    type: Number,
    required: [true, 'Please provide a quantity'],
    min: 1,
  },
  unit: {
    type: String,
    default: '/kg',
  },
}, { _id: false });

const OrderHistorySchema = new mongoose.Schema({
  field: {
    type: String,
    enum: ['status', 'payment'],
    required: true,
  },
  from: {
    type: String,
    default: null,
  },
  to: {
    type: String,
    required: true,
  },
  by: {
    type: String,
    required: true,
  },
  note: {
    type: String,
    default: '',
    maxlength: [200, 'Note is too long'],
  },
  at: {
    type: Date,
    default: Date.now,
  },
}, { _id: false });

const OrderSchema = new mongoose.Schema({
  customerName: {
    type: String,
    required: [true, 'Please provide the customer name'],
    trim: true,
    maxlength: [60, 'Name cannot be more than 60 characters'],
  },
  customerEmail: {
    type: String,
    required: [true, 'Please provide the customer email'],
    trim: true,
    lowercase: true,
  },
  customerPhone: {
    type: String,
    required: [true, 'Please provide a phone number'],
    trim: true,
    maxlength: [20, 'Phone number is too long'],
  },
  deliveryAddress: {
    type: String,
    trim: true,
    maxlength: [600, 'Address is too long'],
  },
  addressLine1: {
    type: String,
    trim: true,
    maxlength: [60, 'Address line 1 is too long'],
  },
  addressLine2: {
    type: String,
    trim: true,
    maxlength: [160, 'Address line 2 is too long'],
  },
  landmark: {
    type: String,
    trim: true,
    maxlength: [100, 'Landmark is too long'],
    default: '',
  },
  city: {
    type: String,
    required: [true, 'Please provide a city'],
    trim: true,
    maxlength: [60, 'City is too long'],
  },
  state: {
    type: String,
    trim: true,
    maxlength: [60, 'State is too long'],
    default: '',
  },
  pincode: {
    type: String,
    required: [true, 'Please provide a pincode'],
    trim: true,
  },
  items: {
    type: [OrderItemSchema],
    required: [true, 'An order needs at least one item'],
    validate: {
      validator: (items) => Array.isArray(items) && items.length > 0,
      message: 'An order needs at least one item',
    },
  },
  totalAmount: {
    type: Number,
    required: [true, 'Please provide a total amount'],
    min: 0,
  },
  paymentMethod: {
    type: String,
    enum: ['cod'],
    default: 'cod',
  },
  paymentStatus: {
    type: String,
    enum: ['unpaid', 'paid'],
    default: 'unpaid',
  },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'delivered', 'cancelled'],
    default: 'pending',
  },
  orderNumber: {
    type: String,
    unique: true,
    sparse: true,
    trim: true,
  },
  idempotencyKey: {
    type: String,
    unique: true,
    sparse: true,
    trim: true,
  },
  history: {
    type: [OrderHistorySchema],
    default: [],
  },
  confirmedAt: {
    type: Date,
    default: null,
  },
  deliveredAt: {
    type: Date,
    default: null,
  },
  cancelledAt: {
    type: Date,
    default: null,
  },
  paidAt: {
    type: Date,
    default: null,
  },
}, { timestamps: true, optimisticConcurrency: true });

export default mongoose.models.Order || mongoose.model('Order', OrderSchema);
