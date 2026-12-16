import { useEffect, useRef, useState } from 'react';

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function HomeHero() {
  const videoRef = useRef(null);
  const [paused, setPaused] = useState(prefersReducedMotion);

  useEffect(() => {
    const video = videoRef.current;
    video.muted = true;
    if (!prefersReducedMotion()) {
      video.play().catch(() => setPaused(true));
    }
  }, []);

  function togglePlayback() {
    const video = videoRef.current;
    if (video.paused) {
      video.play().catch(() => setPaused(true));
      setPaused(false);
    } else {
      video.pause();
      setPaused(true);
    }
  }

  return (
    <section className="hero">
      <video
        ref={videoRef}
        className="hero-video"
        src="/media/vinter-hero.mp4"
        poster="/media/vinter-hero-poster.jpg"
        muted
        loop
        playsInline
        preload="metadata"
        aria-hidden="true"
      />
      <div className="hero-overlay" />
      <div className="hero-content">
        <h1>Vinter</h1>
        <p>Kollektionen i svart, vitt och natur.</p>
        <a href="#produkter" className="btn btn-light">Se alla produkter</a>
      </div>
      <button
        type="button"
        className="hero-toggle"
        onClick={togglePlayback}
        aria-label={paused ? 'Spela upp bakgrundsvideon' : 'Pausa bakgrundsvideon'}
      >
        {paused ? (
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
            <path d="M7 4.5v15l13-7.5z" />
          </svg>
        ) : (
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M8 5v14M16 5v14" />
          </svg>
        )}
      </button>
    </section>
  );
}

export default HomeHero;
