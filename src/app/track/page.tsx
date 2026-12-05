import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { TrackOrderClient } from "@/components/TrackOrderClient";

export default function TrackPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F7F7F7]">
      <Navbar />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <TrackOrderClient />
      </main>
      <Footer />
    </div>
  );
}
