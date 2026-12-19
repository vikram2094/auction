import { NextResponse } from 'next/server';
import os from 'os';

export async function GET() {
  const nets = os.networkInterfaces();
  let lanIp: string | null = null;

  for (const name of Object.keys(nets)) {
    const list = nets[name] ?? [];
    for (const net of list) {
      if (net.family === 'IPv4' && !net.internal) {
        // Prefer standard private LAN ranges
        if (
          net.address.startsWith('192.168.') ||
          net.address.startsWith('10.') ||
          net.address.startsWith('172.')
        ) {
          lanIp = net.address;
          break;
        }
        if (!lanIp) lanIp = net.address;
      }
    }
    if (lanIp && (lanIp.startsWith('192.168.') || lanIp.startsWith('10.'))) break;
  }

  return NextResponse.json({ lanIp });
}

