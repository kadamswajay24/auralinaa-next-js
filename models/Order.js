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
    required: [true, 'Please provide a delivery address'],
    trim: true,
    maxlength: [300, 'Address is too long'],
  },
  city: {
    type: String,
    required: [true, 'Please provide a city'],
    trim: true,
    maxlength: [60, 'City is too long'],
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
}, { timestamps: true });

export default mongoose.models.Order || mongoose.model('Order', OrderSchema);
