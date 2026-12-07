import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { TrackOrderClient } from "@/components/TrackOrderClient";

export default function TrackPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-white">
      <Navbar />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <TrackOrderClient />
      </main>
      <Footer />
    </div>
  );
}
