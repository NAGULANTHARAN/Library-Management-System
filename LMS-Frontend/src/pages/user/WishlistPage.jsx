import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { Heart } from 'lucide-react';
import { BookCard } from '../../components/books/BookCard';
import { BookCardSkeleton } from '../../components/common/Skeleton';
import { PageTransition, PageHeader, EmptyState } from '../../components/common/MotionPrimitives';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';

export const WishlistPage = () => {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchWishlist = async () => {
    setLoading(true);
    try {
      const res = await api.get('/wishlist');
      if (res.data.success) setBooks(res.data.data || []);
    } catch {
      toast.error('Failed to load wishlist');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWishlist();
  }, []);

  const handleRemove = async (bookId) => {
    try {
      const res = await api.post('/wishlist/toggle', { bookId });
      if (res.data.success) {
        setBooks((prev) => prev.filter((b) => b._id !== bookId));
        toast.success(res.data.message);
      }
    } catch {
      toast.error('Failed to remove from wishlist');
    }
  };

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        eyebrow="Saved Shelf"
        title="My Wishlist & Favorites"
        subtitle="Books bookmarked for future reading, downloading, or borrowing."
      />

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
          {[...Array(4)].map((_, i) => (
            <BookCardSkeleton key={i} />
          ))}
        </div>
      ) : books.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="Your Wishlist is Empty"
          description="Explore our digital catalog and tap the heart icon on any book to save it here."
          action={
            <Link to="/user/explore" className="btn-primary">
              Browse Books
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
          {books.map((b) => (
            <BookCard
              key={b._id}
              book={b}
              isWishlisted={true}
              onWishlistToggle={() => handleRemove(b._id)}
              showBorrowAction={true}
            />
          ))}
        </div>
      )}
    </PageTransition>
  );
};
