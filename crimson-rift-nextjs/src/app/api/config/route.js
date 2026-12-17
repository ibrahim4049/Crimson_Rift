import { NextResponse } from 'next/server';
import { DEFAULT_SERVER_IP } from '@/lib/catalog';

export async function GET() {
  return NextResponse.json(
    {
      ok: true,
      serverIp: process.env.SERVER_IP || DEFAULT_SERVER_IP,
      paymentNumbers: {
        bkash: process.env.BKASH_NUMBER || '01XXXXXXXXX',
        nagad: process.env.NAGAD_NUMBER || '01XXXXXXXXX',
        rocket: process.env.ROCKET_NUMBER || '01XXXXXXXXX'
      }
    },
    {
      headers: { 'Cache-Control': 's-maxage=300, stale-while-revalidate=600' }
    }
  );
}
