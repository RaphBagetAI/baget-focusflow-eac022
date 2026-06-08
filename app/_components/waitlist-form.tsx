'use client';

import { useState, useTransition } from 'react';

export function WaitlistForm({ initialCount }: { initialCount: number }) {
  const [email, setEmail] = useState('');
  const [count, setCount] = useState(initialCount);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSuccess(false);

    if (!email) {
      setError('Please enter a valid email address.');
      return;
    }

    startTransition(async () => {
      try {
        const response = await fetch('/api/waitlist', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ email }),
        });

        if (!response.ok) {
           const errorData = await response.json();
           throw new Error(errorData.error || 'Something went wrong.');
        }

        const data = await response.json();
        setCount(data.count);
        setSuccess(true);
        setEmail('');

      } catch (err: any) {
        setError(err.message || 'Failed to join the waitlist. Please try again.');
      }
    });
  };

  return (
    <div className="mt-8">
      {success ? (
        <div className="p-4 bg-green-900 border border-green-700 rounded-lg text-center">
          <p className="font-semibold text-green-300">🎉 Thank you for joining!</p>
          <p className="text-green-400">You're on the list. We'll be in touch soon.</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-4 justify-center">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your email"
            className="w-full sm:w-80 px-4 py-3 rounded-md bg-gray-800 border border-gray-700 text-white focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all"
            required
            disabled={isPending}
          />
          <button
            type="submit"
            disabled={isPending}
            className="bg-purple-600 hover:bg-purple-700 text-white font-bold py-3 px-6 rounded-md transition-all disabled:bg-gray-500 disabled:cursor-not-allowed"
          >
            {isPending ? 'Joining...' : 'Join the waitlist'}
          </button>
        </form>
      )}

      {error && <p className="mt-4 text-red-400 text-center">{error}</p>}

      <p className="mt-6 text-gray-400">
        Join <span className="font-bold text-white">{count}</span> others on the waitlist!
      </p>
    </div>
  );
}
