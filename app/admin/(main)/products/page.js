import Link from 'next/link';
import Image from 'next/image';
import { Fish, Pencil, Plus } from 'lucide-react';
import { redirect } from 'next/navigation';
import { requireAdminUser } from '@/lib/session';
import dbConnect from '@/lib/db';
import Product from '@/models/Product';
import DeleteProductButton from './DeleteProductButton';

export const dynamic = 'force-dynamic';

export default async function AdminProductsPage() {
  if (!(await requireAdminUser())) redirect('/login');

  await dbConnect();
  const productsRaw = await Product.find({}).sort({ createdAt: -1 }).lean();
  const products = productsRaw.map(product => ({
    ...product,
    _id: product._id.toString(),
  }));

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-medium text-ink-900">Products</h1>
          <p className="text-sm text-ink-600 mt-1">Manage your product catalog</p>
        </div>
        <Link href="/admin/products/add" className="bg-coral hover:bg-coral-dark text-white px-4 py-2 rounded-lg transition-colors flex items-center gap-2 text-sm font-medium">
          <Plus size={16} />
          <span>Add product</span>
        </Link>
      </div>

      <div className="bg-white rounded-2xl border border-ink-900/10 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-ink-50 border-b border-ink-900/10">
              <tr>
                <th className="px-6 py-3 text-sm font-medium text-ink-600">Product</th>
                <th className="px-6 py-3 text-sm font-medium text-ink-600">Price</th>
                <th className="px-6 py-3 text-sm font-medium text-ink-600">Status</th>
                <th className="px-6 py-3 text-sm font-medium text-ink-600">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-900/10">
              {products.map((product) => (
                <tr key={product._id} className="hover:bg-ink-50/60 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-4">
                      <div className="w-12 h-12 relative rounded-lg overflow-hidden bg-ink-50 flex items-center justify-center text-ink-400 shrink-0">
                        {product.image ? (
                            <Image src={product.image} alt={product.name} fill className="object-cover" />
                        ) : (
                            <Fish size={18} />
                        )}
                      </div>
                      <div>
                        <p className="font-medium text-ink-900">{product.name}</p>
                        <p className="text-xs text-ink-400">{product.unit}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 font-medium tabular-nums text-ink-900">₹{product.price.toLocaleString('en-IN')}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2 text-sm text-ink-600">
                        <span className={`h-2 w-2 rounded-full shrink-0 ${product.stockQuantity > 0 ? 'bg-green-600' : 'bg-red-600'}`} />
                        <span>{product.stockQuantity > 0 ? <><span className="tabular-nums">{product.stockQuantity}</span> in stock</> : 'Out of stock'}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <Link href={`/admin/products/${product._id.toString()}/edit`} className="text-ink-400 hover:text-ink-900 transition-colors" title="Edit">
                        <Pencil size={18} />
                      </Link>
                      <DeleteProductButton id={product._id.toString()} productName={product.name} />

                    </div>
                  </td>
                </tr>
              ))}
              {products.length === 0 && (
                  <tr>
                      <td colSpan="4" className="text-center py-8 text-ink-600">
                          No products found. Add one to get started.
                      </td>
                  </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
