'use client';

import { useState } from 'react';
import { MyOrders } from './MyOrders';
import { MyProfileCard } from './MyProfileCard';

/** Profile + orders, sharing the customer's phone (used to pre-fill M-Pesa). */
export function PortalOrders({ payEnabled }: { payEnabled: boolean }) {
  const [phone, setPhone] = useState('');
  return (
    <>
      <div className="bg-white border border-slate-200 rounded-3xl p-6 soft-card-shadow">
        <h2 className="text-base font-bold text-jungle mb-4">My details</h2>
        <MyProfileCard onPhone={setPhone} />
      </div>
      <div className="bg-white border border-slate-200 rounded-3xl p-6 soft-card-shadow">
        <h2 className="text-xl font-bold text-jungle mb-4">My suits</h2>
        <MyOrders payEnabled={payEnabled} phone={phone} />
      </div>
    </>
  );
}
