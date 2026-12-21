import { auth } from '@/auth';
import HomePage from './components/HomePage';
import dbConnect from '@/lib/db';
import Product from '@/models/Product';

export default async function Home() {
  const session = await auth();

  // A database outage should degrade to an empty catalog, not a 500
  // for the whole landing page.
  let productsPlain = [];
  try {
    await dbConnect();
    const products = await Product.find({ inStock: { $ne: false } })
      .sort({ createdAt: -1 })
      .lean();

    productsPlain = products.map(product => ({
      ...product,
      stockQuantity: product.stockQuantity ?? 0,
      id: product._id.toString(),
      _id: product._id.toString(),
    }));
  } catch (error) {
    console.error('Failed to load products:', error);
  }

  return (
    <HomePage user={session?.user} products={productsPlain} />
  );
}
