'use client';

import { useSession, signOut } from 'next-auth/react';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export const useSessionCheck = () => {
const { data: session, status } = useSession();
const router = useRouter();
console.log({status})
useEffect(() => {
 if (status === 'loading') return;
  if (status === "authenticated" && session?.expires) {
    const sessionExpiryDate = new Date(session?.expires);
    const now = new Date();

    if (sessionExpiryDate < now) {
      
        signOut({ redirect: false }).then(() => {
        router.replace('/login?reason=session-expired');
        });
    }
    if(!session){
        signOut({ redirect: false }).then(() => {
            router.replace('/login?reason=session-expired');
            }); 
    }
  }
}, [session, status, router]);
};
