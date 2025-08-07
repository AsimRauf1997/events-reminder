

import { Button } from '@/components/ui/button';
import Link from 'next/link';

export const metadata = {
    title: '404 - Page Not Found',
    description: 'Sorry, the page you are looking for does not exist.',
  };
  
export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center text-center p-6">
      <h1 className="text-4xl font-bold mb-4">404 - Page Not Found</h1>
      <p className="text-lg mb-6">Sorry, the page you are looking for doesn’t exist.</p>
      <Link href="/">
        <Button >
          Go to Home
        </Button>
      </Link>
    </div>
  );
}
