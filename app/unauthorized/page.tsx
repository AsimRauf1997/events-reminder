// app/unauthorized/page.tsx

'use client';

import Link from 'next/link';

export default function UnauthorizedPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center text-center p-6">
      <h1 className="text-4xl font-bold text-yellow-600 mb-4">401 - Unauthorized</h1>
      <p className="text-lg mb-6 text-gray-700">
        You are not authorized to view this page. Please log in first.
      </p>
      <Link href="/auth/signin">
        <button className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition">
          Go to Login
        </button>
      </Link>
    </div>
  );
}
