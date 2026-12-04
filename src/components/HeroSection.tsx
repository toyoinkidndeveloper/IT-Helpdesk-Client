import React from 'react';

export default function HeroSection() {
  const handleMouseMove = (e: React.MouseEvent) => {
    // Logika interaksi mouse opsional di sini jika dibutuhkan nanti
  };

  return (
    /* Wrapper utama dan background */
    <div
      onMouseMove={handleMouseMove}
      className="min-h-screen flex flex-col bg-[#eef1fb] overflow-x-hidden selection:bg-[#4f86f0]/20 relative"
    >
      {/* Background: foto pabrik + overlay lavender pucat */}
      <div
        className="fixed inset-0 z-0 overflow-hidden pointer-events-none"
       style={{
  backgroundImage: "linear-gradient(var(--bg-overlay, rgba(238,241,251,0.86)), var(--bg-overlay, rgba(238,241,251,0.92))), url('/factory-bg.jpg')",
  backgroundSize: "cover",
  backgroundPosition: "center",
}}
      />

    <div className="relative z-10 flex-1 flex flex-col items-center justify-center p-6 text-center">
        
    <div className="hero-glass p-8 md:p-12 rounded-2xl max-w-4xl w-full mx-auto flex flex-col items-center">
      {/* Implementasi Judul Hero Section yang Rapi di Mobile dan Laptop */}
      <h1 className="shimmer-text text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold bg-clip-text text-transparent mb-4 font-modern leading-tight md:leading-normal text-center max-w-full md:max-w-4xl mx-auto px-4">
        {/* Baris 1 */}
        <span className="inline-block sm:inline whitespace-nowrap">
          Selamat Datang
        </span>
        
        <br className="block sm:hidden" />
        
        {/* Baris 2 */}
        <span className="inline-block sm:inline whitespace-nowrap sm:ml-2">
          di Sistem
        </span>
        
        <br className="block sm:hidden" />
        
        {/* Baris 3 */}
        <span className="text-blue-600 inline-block sm:inline whitespace-nowrap sm:ml-2">
          IT Helpdesk
        </span>
      </h1>

          <p className="text-slate-600 text-base md:text-lg">
            Solusi cepat dan andal untuk mengatasi kendala sistem operasional pabrik dan manajemen IT kamu.
          </p>
          
        </div>

      </div>
    </div>
  );
}
