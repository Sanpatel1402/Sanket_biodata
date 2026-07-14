import { Component, signal, ElementRef, ViewChild, AfterViewInit, OnDestroy, HostListener } from '@angular/core';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
}

@Component({
  selector: 'app-root',
  imports: [],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css',
})
export class App implements AfterViewInit, OnDestroy {
  protected readonly isMenuOpen = signal(false);
  protected readonly activeSection = signal('about');

  // Lightbox signal controls for stylish popup overlay
  protected readonly activeLightboxImage = signal<string | null>(null);
  protected readonly activeLightboxCaption = signal<string | null>(null);

  protected readonly currentLang = signal<'EN' | 'GJ'>('EN');

  toggleLanguage() {
    this.currentLang.set(this.currentLang() === 'EN' ? 'GJ' : 'EN');
  }

  getText(en: string, gj: string): string {
    return this.currentLang() === 'EN' ? en : gj;
  }


  @ViewChild('particleCanvas') canvasRef!: ElementRef<HTMLCanvasElement>;
  
  private animationFrameId: number | null = null;
  private particles: Particle[] = [];
  private mouse = { x: -1000, y: -1000, active: false };

  toggleMenu() {
    this.isMenuOpen.set(!this.isMenuOpen());
  }

  closeMenu() {
    this.isMenuOpen.set(false);
  }

  openLightbox(src: string, caption: string) {
    this.activeLightboxImage.set(src);
    this.activeLightboxCaption.set(caption);
    document.body.style.overflow = 'hidden'; // Stop page scrolling under popup
  }

  closeLightbox() {
    this.activeLightboxImage.set(null);
    this.activeLightboxCaption.set(null);
    document.body.style.overflow = ''; // Restore scrolling
  }

  // Close lightbox on Escape key
  @HostListener('window:keydown.escape', [])
  onEscapePressed() {
    this.closeLightbox();
  }

  @HostListener('window:scroll', [])
  onWindowScroll() {
    const sections = ['about', 'skills', 'education', 'family', 'hobbies', 'gallery'];
    const scrollPos = window.scrollY || document.documentElement.scrollTop || document.body.scrollTop || 0;
    const offset = 120; // Top offsets for sticky headers

    for (const section of sections) {
      const el = document.getElementById(section);
      if (el) {
        const top = el.offsetTop - offset;
        const height = el.offsetHeight;
        if (scrollPos >= top && scrollPos < top + height) {
          this.activeSection.set(section);
          break;
        }
      }
    }
  }

  ngAfterViewInit() {
    this.initParticles();
    this.initScrollReveal();
  }

  ngOnDestroy() {
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
    }
  }

  private initScrollReveal() {
    const reveals = document.querySelectorAll('.reveal');
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });

    reveals.forEach(el => observer.observe(el));
  }

  private initParticles() {
    const canvas = this.canvasRef.nativeElement;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resizeCanvas();

    window.addEventListener('resize', resizeCanvas);

    // Track mouse
    const onMouseMove = (e: MouseEvent) => {
      this.mouse.x = e.clientX;
      this.mouse.y = e.clientY;
      this.mouse.active = true;
    };
    const onMouseLeave = () => {
      this.mouse.active = false;
    };
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseleave', onMouseLeave);

    // Initialize particles matching reference theme: Pink, Cyan, Violet
    const particleCount = Math.min(85, Math.floor((canvas.width * canvas.height) / 14000));
    this.particles = [];
    const colors = ['#ec4899', '#22d3ee', '#a78bfa'];

    for (let i = 0; i < particleCount; i++) {
      this.particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        vx: (Math.random() - 0.5) * 0.75, // slightly faster drift
        vy: (Math.random() - 0.5) * 0.75,
        radius: Math.random() * 2 + 1.2,
        color: colors[Math.floor(Math.random() * colors.length)]
      });
    }

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      // Update & Draw particles
      this.particles.forEach((p, idx) => {
        p.x += p.vx;
        p.y += p.vy;

        // Bounce on boundaries
        if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
        if (p.y < 0 || p.y > canvas.height) p.vy *= -1;

        // Mouse attraction/repulsion
        if (this.mouse.active) {
          const dx = this.mouse.x - p.x;
          const dy = this.mouse.y - p.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 155) {
            const force = (155 - dist) / 1450;
            p.x -= dx * force;
            p.y -= dy * force;
          }
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.shadowBlur = 3;
        ctx.shadowColor = p.color;
        ctx.fill();
        ctx.shadowBlur = 0;

        // Connections
        for (let j = idx + 1; j < this.particles.length; j++) {
          const p2 = this.particles[j];
          const dx = p.x - p2.x;
          const dy = p.y - p2.y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < 95) {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.strokeStyle = `rgba(236, 72, 153, ${0.14 * (1 - dist / 95)})`;
            ctx.lineWidth = 0.8;
            ctx.stroke();
          }
        }
      });

      this.animationFrameId = requestAnimationFrame(animate);
    };

    animate();
  }
}
