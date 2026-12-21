'use client';

import { useEffect, useState } from 'react';

interface HealthResponse {
  success: boolean;
  message: string;
}

export default function Home() {
  const [data, setData] = useState<HealthResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const checkBackend = async () => {
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL;

        if (!apiUrl) {
          throw new Error('Backend API URL is missing!');
        }

        const response = await fetch(`${apiUrl}/api/health`);

        if (!response.ok) {
          throw new Error('Backend API request failed!');
        }

        const result: HealthResponse = await response.json();

        setData(result);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Something went wrong');
      } finally {
        setLoading(false);
      }
    };

    checkBackend();
  }, []);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-6">
      <h1 className="text-3xl font-bold">Welcome to CaterPro</h1>

      <p className="text-gray-600">Catering Service Management Platform</p>

      {loading && <p>Connecting to Backend...</p>}

      {data && (
        <div className="rounded-lg bg-green-100 p-5 text-green-800">
          <h2 className="font-bold">Backend Connected!</h2>
          <p>{data.message}</p>
        </div>
      )}

      {error && (
        <div className="rounded-lg bg-red-100 p-5 text-red-800">
          <h2 className="font-bold">Backend Connection Failed!</h2>
          <p>{error}</p>
        </div>
      )}
    </main>
  );
}
