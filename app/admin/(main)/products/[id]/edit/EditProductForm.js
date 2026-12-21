'use client';

import { useActionState, useEffect } from 'react';
import { ArrowLeft, Loader2, Upload } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { updateProduct } from '@/app/lib/actions';
import Link from 'next/link';
import Image from 'next/image';

export default function EditProductPage({ params, product }) {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(
    updateProduct.bind(null, product._id), 
    null
  );

  useEffect(() => {
    if (state?.message && state.message.includes('success')) {
      const timer = setTimeout(() => {
        router.push('/admin/products');
      }, 600);
      return () => clearTimeout(timer);
    }
  }, [state, router]);

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center space-x-4 mb-6">
        <Link href="/admin/products" className="text-ink-400 hover:text-ink-900 transition-colors">
          <ArrowLeft size={20} />
        </Link>
        <h1 className="text-2xl font-medium text-ink-900">Edit product: {product.name}</h1>
      </div>

      <div className="bg-white rounded-2xl border border-ink-900/10 p-8">
        <form action={formAction} className="space-y-6">
          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label htmlFor="name" className="text-sm font-medium text-ink-600">Product name</label>
              <input type="text" id="name" name="name" defaultValue={product.name} required className="w-full px-4 py-2 rounded-lg border border-ink-900/15 focus:outline-none focus:ring-2 focus:ring-coral/25 focus:border-coral transition-colors" />
            </div>
            
            <div className="space-y-2">
              <label htmlFor="price" className="text-sm font-medium text-ink-600">Price (₹)</label>
              <input type="number" id="price" name="price" defaultValue={product.price} required min="0" className="w-full px-4 py-2 rounded-lg border border-ink-900/15 focus:outline-none focus:ring-2 focus:ring-coral/25 focus:border-coral transition-colors" />
            </div>

            <div className="space-y-2">
              <label htmlFor="stockQuantity" className="text-sm font-medium text-ink-600">Stock quantity</label>
              <input type="number" id="stockQuantity" name="stockQuantity" defaultValue={product.stockQuantity || 0} required min="0" className="w-full px-4 py-2 rounded-lg border border-ink-900/15 focus:outline-none focus:ring-2 focus:ring-coral/25 focus:border-coral transition-colors" />
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-2">
                <label htmlFor="category" className="text-sm font-medium text-ink-600">Category</label>
                <select id="category" name="category" defaultValue={product.category} required className="w-full px-4 py-2 rounded-lg border border-ink-900/15 focus:outline-none focus:ring-2 focus:ring-coral/25 focus:border-coral transition-colors">
                    <option value="">Select Category</option>
                    <option value="Fish">Fish</option>
                    <option value="Prawns">Prawns</option>
                    <option value="Crabs">Crabs</option>
                    <option value="Lobster">Lobster</option>
                    <option value="Squid">Squid</option>
                    <option value="Shellfish">Shellfish</option>
                </select>
            </div>

            <div className="space-y-2">
              <label htmlFor="unit" className="text-sm font-medium text-ink-600">Unit</label>
              <input type="text" id="unit" name="unit" defaultValue={product.unit} className="w-full px-4 py-2 rounded-lg border border-ink-900/15 focus:outline-none focus:ring-2 focus:ring-coral/25 focus:border-coral transition-colors" />
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="description" className="text-sm font-medium text-ink-600">Description</label>
            <textarea id="description" name="description" rows="3" defaultValue={product.description} required className="w-full px-4 py-2 rounded-lg border border-ink-900/15 focus:outline-none focus:ring-2 focus:ring-coral/25 focus:border-coral transition-colors"></textarea>
          </div>

          <div className="space-y-2">
            <label htmlFor="certification" className="text-sm font-medium text-ink-600">Certification</label>
            <input type="text" id="certification" name="certification" defaultValue={product.certification} className="w-full px-4 py-2 rounded-lg border border-ink-900/15 focus:outline-none focus:ring-2 focus:ring-coral/25 focus:border-coral transition-colors" />
          </div>

          <div className="space-y-2">
            <label htmlFor="image" className="text-sm font-medium text-ink-600">Product image</label>
            
            {product.image && (
                <div className="relative w-32 h-32 mb-4 rounded-lg overflow-hidden border border-ink-900/10">
                    <Image src={product.image} alt={product.name} fill className="object-cover" />
                </div>
            )}

            <div className="border-2 border-dashed border-ink-900/15 rounded-lg p-6 text-center hover:bg-ink-50 transition-colors cursor-pointer relative">
                <input type="file" id="image" name="image" accept="image/*" className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
                <div className="space-y-2 pointer-events-none flex flex-col items-center">
                    <Upload size={28} className="text-ink-400" />
                    <p className="text-sm text-ink-600">
                        {product.image ? 'Click to replace image' : 'Click to upload image'}
                    </p>
                    <p className="text-xs text-ink-400">JPG, PNG, WebP, AVIF or GIF up to 5MB</p>
                </div>
            </div>
          </div>

          <div className="pt-4">
            <button 
              type="submit" 
              disabled={isPending} 
              className="w-full bg-coral hover:bg-coral-dark text-white font-medium py-3 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isPending && <Loader2 size={18} className="animate-spin" />}
              <span>{isPending ? 'Updating product' : 'Update product'}</span>
            </button>
          </div>

          {state?.message && (
            <div className={`p-4 rounded-lg text-center text-sm font-medium ${state.message.includes('success') ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
              {state.message} {state.message.includes('success') && 'Redirecting…'}
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
