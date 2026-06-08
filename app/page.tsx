
import { WaitlistForm } from "@/components/waitlist-form";
import { neon } from '@neondatabase/serverless';

// This is a workaround to make sure the env var is read at runtime
const getDbUrl = () => process.env.DATABASE_URL;

async function getDbClient() {
    const dbUrl = getDbUrl();
    if (!dbUrl) {
        throw new Error("DATABASE_URL is not set.");
    }
    return neon(dbUrl);
}

type WeatherData = {
  current_weather?: {
    temperature: number;
  };
  error?: boolean;
  reason?: string;
};

async function getWaitlistCount(): Promise<number> {
    const sql = await getDbClient();
    try {
        const result = await sql`SELECT COUNT(*) as count FROM signups`;
        return parseInt(result[0].count as string, 10);
    } catch (e) {
        if (e instanceof Error && (e.message.includes('does not exist') || e.message.includes('relation "signups" does not exist'))) {
            console.log("Signups table not found, creating it...");
            await sql`CREATE TABLE signups (id SERIAL PRIMARY KEY, email VARCHAR(255) NOT NULL UNIQUE, created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP);`;
            return 0;
        }
        console.error("Error fetching waitlist count:", e);
        return 0; // Return 0 on other errors
    }
}


async function getSFWeather(): Promise<WeatherData> {
    const url = "https://api.open-meteo.com/v1/forecast?latitude=37.77&longitude=-122.42&current_weather=true&temperature_unit=celsius";
    try {
        const res = await fetch(url, { next: { revalidate: 300 } });
        if (!res.ok) {
            console.error("Failed to fetch weather:", await res.text());
            return { error: true, reason: "API response not OK."};
        }
        const data = await res.json();
        return data;
    } catch (error) {
        console.error("Error fetching weather:", error);
        return { error: true, reason: "Failed to fetch." };
    }
}

export default async function HomePage() {
  const [initialCount, weather] = await Promise.all([
      getWaitlistCount(),
      getSFWeather()
  ]);

  const sfTemp = weather?.current_weather?.temperature;

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gray-900 text-white p-8">
      <div className="absolute top-4 right-4 text-gray-400 text-sm">
        {sfTemp !== undefined ? `San Francisco: ${Math.round(sfTemp)}°C` : 'Loading weather...'}
      </div>

      <div className="text-center w-full max-w-xl">
        <h1 className="text-5xl md:text-6xl font-extrabold mb-4 bg-gradient-to-r from-purple-400 to-pink-600 text-transparent bg-clip-text">
          FocusFlow
        </h1>
        <p className="text-lg text-gray-300 mb-8">
          Stop procrastinating and find your flow. The ultimate productivity app is coming soon.
        </p>

        <WaitlistForm initialCount={initialCount} />

      </div>
       <footer className="absolute bottom-4 text-gray-500 text-sm">
          Built with focus.
      </footer>
    </main>
  );
}
