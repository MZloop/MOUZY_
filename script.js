/* ================================================== */
/* MOUZY CINEMATIC WEBSITE JAVASCRIPT               */
/* ================================================== */

document.addEventListener('DOMContentLoaded', () => {

    // Register GSAP ScrollTrigger
    gsap.registerPlugin(ScrollTrigger);

    // ==============================================
    // 1. LENIS SMOOTH SCROLLING INITIALIZATION
    // ==============================================
    const lenis = new Lenis({
        duration: 1.2,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        orientation: 'vertical',
        gestureOrientation: 'vertical',
        smoothWheel: true,
        wheelMultiplier: 1,
        touchMultiplier: 2,
    });

    function raf(time) {
        lenis.raf(time);
        requestAnimationFrame(raf);
    }
    requestAnimationFrame(raf);

    // Sync Lenis with GSAP ScrollTrigger
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => {
        lenis.raf(time * 1000);
    });
    gsap.ticker.lagSmoothing(0);

    // ==============================================
    // 2. CASINO JACKPOT LOADER + BAR DISMISSAL
    // ==============================================
    const loader = document.getElementById('loader');
    const loaderBar = document.getElementById('loader-bar');

    // --- Slot Machine Animation Engine ---
    const reels = document.querySelectorAll('.slot-reel');
    const ITEM_H = 80; // height of each slot item (px)
    const BANANA_OFFSET = 4 * ITEM_H;  // 320px — full banana jackpot row
    const LETTER_OFFSET = 5 * ITEM_H;  // 400px — MOUZY letter row
    const TOTAL_ITEMS = 6;

    // Phase 1: Fast spin through fruits & land on BANANA (🍌 🍌 🍌 🍌 🍌)
    reels.forEach((reel, i) => {
        const strip = reel.querySelector('.slot-strip');

        const spinDuration = 550 + i * 180; // ms: staggered stop for each reel
        const spinDelay = i * 70;

        strip.style.transition = 'none';
        strip.style.transform = 'translateY(0)';

        let spinning = true;
        let fastScrollPos = 0;
        const FAST_SPEED = 7; // speed of fruit spin

        function fastSpin() {
            if (!spinning) return;
            fastScrollPos = (fastScrollPos + FAST_SPEED) % (TOTAL_ITEMS * ITEM_H);
            strip.style.transition = 'none';
            strip.style.transform = `translateY(-${fastScrollPos}px)`;
            requestAnimationFrame(fastSpin);
        }

        setTimeout(() => {
            requestAnimationFrame(fastSpin);

            // Ease into BANANA position (index 4)
            setTimeout(() => {
                spinning = false;
                strip.style.transition = `transform 0.5s cubic-bezier(0.2, 1, 0.3, 1)`;
                strip.style.transform = `translateY(-${BANANA_OFFSET}px)`;

                // Flash individual reel on banana landing
                setTimeout(() => {
                    reel.classList.add('jackpot-win');
                }, 500);
            }, spinDuration);
        }, spinDelay);
    });

    // Phase 2: After all 5 reels show FULL BANANAS (🍌 🍌 🍌 🍌 🍌), reveal MOUZY
    const totalBananaTime = 70 * 4 + 550 + 180 * 4 + 500; // ~2000ms

    setTimeout(() => {
        // Pause on full banana jackpot for 600ms, then reveal M-O-U-Z-Y
        reels.forEach((reel, i) => {
            const strip = reel.querySelector('.slot-strip');
            setTimeout(() => {
                strip.style.transition = `transform 0.6s cubic-bezier(0.25, 1, 0.5, 1)`;
                strip.style.transform = `translateY(-${LETTER_OFFSET}px)`;

                // Remove flash after reveal
                setTimeout(() => reel.classList.remove('jackpot-win'), 800);
            }, i * 70);
        });
    }, totalBananaTime);

    // Progress bar sync
    const totalSlotTime = totalBananaTime + 600 + 600; // ~3200ms
    let progress = 0;
    const barSteps = 16;
    const barInterval = totalSlotTime / barSteps;

    const progressInterval = setInterval(() => {
        progress = Math.min(progress + (100 / barSteps), 100);
        if (loaderBar) loaderBar.style.width = progress + '%';

        if (progress >= 100) {
            clearInterval(progressInterval);
            setTimeout(() => {
                if (loader) loader.classList.add('loaded');
                initScrollAnimations();
            }, 550);
        }
    }, barInterval);

    // ==============================================
    // 3. HERO CANVAS IMAGE SEQUENCE SCRUBBING ENGINE
    // ==============================================
    const canvas = document.getElementById('hero-canvas');
    const heroSection = document.getElementById('hero');

    if (canvas && heroSection) {
        const context = canvas.getContext('2d', { alpha: false, desynchronized: true });
        const headerEl = document.querySelector('.header-container');

        let lastCanvasW = 0, lastCanvasH = 0;
        let renderScheduled = false;
        let lastRenderedIdx = -1;

        // Set canvas to actual viewport size for full-bright coverage
        function resizeCanvas() {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
            if (context) {
                context.imageSmoothingEnabled = true;
                context.imageSmoothingQuality = 'medium';
            }
            lastRenderedIdx = -1;
            requestRender();
        }

        const frameCount = 650;
        const currentFrame = index => (
            `assets/hero_webp/frame_${String(index + 1).padStart(5, '0')}.webp`
        );

        const images = new Array(frameCount);
        const loadedFlags = new Array(frameCount).fill(false);
        const imageSequence = { frame: 0 };

        resizeCanvas();
        window.addEventListener('resize', resizeCanvas);

        // Preload frame 0 immediately
        const firstImg = new Image();
        firstImg.onload = function () {
            loadedFlags[0] = true;
            images[0] = firstImg;
            requestRender();
        };
        firstImg.src = currentFrame(0);
        images[0] = firstImg;

        // Progressive streaming loader to prevent UI freezes
        let loadIndex = 1;
        const BATCH_SIZE = 30;

        function loadNextBatch() {
            const end = Math.min(loadIndex + BATCH_SIZE, frameCount);
            for (let i = loadIndex; i < end; i++) {
                const img = new Image();
                const idx = i;
                img.onload = function () {
                    loadedFlags[idx] = true;
                    if (idx === Math.round(imageSequence.frame)) {
                        requestRender();
                    }
                };
                img.src = currentFrame(i);
                images[i] = img;
            }
            loadIndex = end;
            if (loadIndex < frameCount) {
                if ('requestIdleCallback' in window) {
                    requestIdleCallback(loadNextBatch, { timeout: 60 });
                } else {
                    setTimeout(loadNextBatch, 25);
                }
            }
        }
        setTimeout(loadNextBatch, 10);

        function requestRender() {
            if (!renderScheduled) {
                renderScheduled = true;
                requestAnimationFrame(render);
            }
        }

        // Draw current frame with cover-fit scaling (fills entire canvas)
        function render() {
            renderScheduled = false;
            let idx = Math.round(imageSequence.frame);
            if (idx < 0) idx = 0;
            if (idx >= frameCount) idx = frameCount - 1;

            // If exact frame is still downloading during rapid scrub, find closest loaded frame
            let targetIdx = idx;
            if (!loadedFlags[targetIdx]) {
                for (let offset = 1; offset < 40; offset++) {
                    if (idx - offset >= 0 && loadedFlags[idx - offset]) {
                        targetIdx = idx - offset;
                        break;
                    } else if (idx + offset < frameCount && loadedFlags[idx + offset]) {
                        targetIdx = idx + offset;
                        break;
                    }
                }
            }

            if (!images[targetIdx] || !loadedFlags[targetIdx]) return;
            const cw = canvas.width, ch = canvas.height;
            if (targetIdx === lastRenderedIdx && cw === lastCanvasW && ch === lastCanvasH) return;

            const img = images[targetIdx];
            const iw = img.naturalWidth || 1920, ih = img.naturalHeight || 1080;
            if (!iw || !ih) return;

            const imgRatio = iw / ih;
            const canvasRatio = cw / ch;
            let sx, sy, sw, sh;
            if (imgRatio > canvasRatio) {
                sh = ih;
                sw = sh * canvasRatio;
                sx = (iw - sw) / 2;
                sy = 0;
            } else {
                sw = iw;
                sh = sw / canvasRatio;
                sx = 0;
                sy = (ih - sh) / 2;
            }

            context.drawImage(img, sx, sy, sw, sh, 0, 0, cw, ch);
            lastRenderedIdx = targetIdx;
            lastCanvasW = cw;
            lastCanvasH = ch;
        }

        gsap.to(imageSequence, {
            frame: frameCount - 1,
            snap: "frame",
            ease: "none",
            scrollTrigger: {
                trigger: heroSection,
                start: 'top top',
                end: '+=250%',
                scrub: 0.5,
                pin: true
            },
            onUpdate: requestRender
        });

        // Fade out the scroll hint FAST (only visible at frame 0)
        const scrollHint = document.querySelector('.hero-scroll-hint');
        if (scrollHint) {
            gsap.to(scrollHint, {
                opacity: 0,
                scrollTrigger: {
                    trigger: heroSection,
                    start: 'top top',
                    end: '+=80',
                    scrub: true
                }
            });
        }

        // Show hero-end-content when frame approaches 650 (last ~100 frames)
        const heroEndContent = document.querySelector('.hero-end-content');
        if (heroEndContent) {
            ScrollTrigger.create({
                trigger: heroSection,
                start: 'top top',
                end: '+=250%',
                scrub: true,
                onUpdate: (self) => {
                    const progress = self.progress;
                    // Show at ~85% progress (around frame 550)
                    if (progress > 0.85) {
                        heroEndContent.classList.add('visible');
                    } else {
                        heroEndContent.classList.remove('visible');
                    }
                }
            });
        }

        // Reliably hide/show navbar based on scroll position within hero pin zone
        const heroPinEnd = 2.5 * window.innerHeight;
        function updateNavbarVisibility() {
            if (!headerEl) return;
            if (window.scrollY < heroPinEnd) {
                headerEl.classList.add('hidden');
            } else {
                headerEl.classList.remove('hidden');
            }
        }
        window.addEventListener('scroll', updateNavbarVisibility, { passive: true });
        // Apply on load immediately
        updateNavbarVisibility();
    }

    // ==============================================
    // 4. NAVBAR SCROLL STATE & MOBILE MENU
    // ==============================================
    const navbar = document.getElementById('main-navbar');
    const mobileToggle = document.getElementById('mobile-toggle');
    const mobileClose = document.getElementById('mobile-close');
    const mobileMenu = document.getElementById('mobile-menu');
    const mobileLinks = document.querySelectorAll('.mobile-link');

    window.addEventListener('scroll', () => {
        if (window.scrollY > 80) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }
        updateActiveNavLink();
    });

    if (mobileToggle && mobileMenu) {
        mobileToggle.addEventListener('click', () => {
            mobileMenu.classList.add('active');
            lenis.stop();
        });
    }

    if (mobileClose && mobileMenu) {
        mobileClose.addEventListener('click', () => {
            mobileMenu.classList.remove('active');
            lenis.start();
        });
    }

    mobileLinks.forEach(link => {
        link.addEventListener('click', () => {
            if (mobileMenu) mobileMenu.classList.remove('active');
            lenis.start();
        });
    });

    function updateActiveNavLink() {
        const navItems = document.querySelectorAll('.nav-item');
        const scrollY = window.scrollY;
        const viewportHeight = window.innerHeight;
        let currentSection = '';

        // Use nav hrefs to find matching sections and check via getBoundingClientRect
        // This works correctly even when GSAP pin-spacer wraps sections
        navItems.forEach(item => {
            const href = item.getAttribute('href');
            if (!href || href === '#') return;
            const section = document.querySelector(href);
            if (!section) return;
            const rect = section.getBoundingClientRect();
            // Section is "active" when its top is above 40% of viewport
            if (rect.top <= viewportHeight * 0.4) {
                currentSection = href;
            }
        });

        navItems.forEach(item => {
            item.classList.remove('active');
            if (item.getAttribute('href') === currentSection) {
                item.classList.add('active');
            }
        });
    }

    // Smooth scroll for nav anchors
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            const targetId = this.getAttribute('href');
            if (targetId === '#') return;
            const targetElement = document.querySelector(targetId);
            if (targetElement) {
                e.preventDefault();
                lenis.scrollTo(targetElement, { offset: -80 });
            }
        });
    });

    // ==============================================
    // 5. PINNED HORIZONTAL SCROLL SECTION (#quality)
    // ==============================================
    function initScrollAnimations() {
        const qualitySection = document.getElementById('quality');
        const track = document.getElementById('horizontal-track');

        if (qualitySection && track) {
            const getScrollAmount = () => {
                return -(track.scrollWidth - window.innerWidth + 200);
            };

            gsap.to(track, {
                x: getScrollAmount,
                ease: 'none',
                scrollTrigger: {
                    trigger: qualitySection,
                    start: 'top top',
                    end: () => `+=${track.scrollWidth}`,
                    pin: true,
                    scrub: 1,
                    invalidateOnRefresh: true,
                    onRefresh: (self) => {
                        // Extend yellow background into GSAP pin-spacer
                        if (self.spacer) {
                            self.spacer.style.backgroundColor = '#EAB308';
                        }
                    },
                    onToggle: (self) => {
                        if (self.spacer) {
                            self.spacer.style.backgroundColor = '#EAB308';
                        }
                    }
                }
            });

            // Also set spacer bg immediately after creation
            setTimeout(() => {
                const spacer = qualitySection.parentElement;
                if (spacer && spacer.classList.contains('pin-spacer')) {
                    spacer.style.backgroundColor = '#EAB308';
                }
            }, 100);
        }

        // Parallax elements in farm section
        gsap.utils.toArray('.parallax-element').forEach(element => {
            const speed = parseFloat(element.getAttribute('data-speed')) || 0.2;
            gsap.to(element, {
                y: (i, target) => -ScrollTrigger.maxScroll(window) * speed,
                ease: 'none',
                scrollTrigger: {
                    trigger: element.parentElement,
                    start: 'top bottom',
                    end: 'bottom top',
                    scrub: true
                }
            });
        });

        // ==============================================
        // 6. STATISTICS COUNTER ANIMATION (#stats)
        // ==============================================
        const counterNumbers = document.querySelectorAll('.counter-number');
        counterNumbers.forEach(counter => {
            const target = parseInt(counter.getAttribute('data-target'), 10);

            ScrollTrigger.create({
                trigger: counter,
                start: 'top 85%',
                once: true,
                onEnter: () => {
                    gsap.fromTo(counter,
                        { textContent: 0 },
                        {
                            textContent: target,
                            duration: 2.5,
                            ease: 'power2.out',
                            snap: { textContent: 1 },
                            onUpdate: function () {
                                counter.textContent = Math.floor(this.targets()[0].textContent);
                            }
                        }
                    );
                }
            });
        });
    }

    // ==============================================
    // 7. PRODUCT CATEGORY TAB FILTERING (#products)
    // ==============================================
    const tabBtns = document.querySelectorAll('.tab-btn');
    const productCards = document.querySelectorAll('.product-card');

    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            tabBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            const category = btn.getAttribute('data-category');

            productCards.forEach(card => {
                const cardCat = card.getAttribute('data-cat');
                if (category === 'all' || cardCat === category) {
                    gsap.to(card, { opacity: 1, scale: 1, duration: 0.4, display: 'flex' });
                } else {
                    gsap.to(card, { opacity: 0, scale: 0.8, duration: 0.4, display: 'none' });
                }
            });
        });
    });

    // ==============================================
    // 8. 3D PERSPECTIVE TILT EFFECT ON CARDS
    // ==============================================
    const tiltCards = document.querySelectorAll('.3d-tilt');
    tiltCards.forEach(card => {
        card.addEventListener('mousemove', (e) => {
            const rect = card.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;

            const centerX = rect.width / 2;
            const centerY = rect.height / 2;

            const rotateX = (centerY - y) / 12;
            const rotateY = (x - centerX) / 12;

            card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-8px)`;
        });

        card.addEventListener('mouseleave', () => {
            card.style.transform = `perspective(1000px) rotateX(0deg) rotateY(0deg) translateY(0px)`;
        });
    });

    // ==============================================
    // 9. FRANCHISE PARTNERSHIP MODAL
    // ==============================================
    const franchiseModal = document.getElementById('franchise-modal');
    const openModalBtn = document.getElementById('open-franchise-modal');
    const closeModalBtn = document.getElementById('close-modal');
    const franchiseForm = document.getElementById('franchise-form');

    if (openModalBtn && franchiseModal) {
        openModalBtn.addEventListener('click', () => {
            franchiseModal.classList.add('active');
            lenis.stop();
        });
    }

    if (closeModalBtn && franchiseModal) {
        closeModalBtn.addEventListener('click', () => {
            franchiseModal.classList.remove('active');
            lenis.start();
        });
    }

    if (franchiseModal) {
        franchiseModal.addEventListener('click', (e) => {
            if (e.target === franchiseModal) {
                franchiseModal.classList.remove('active');
                lenis.start();
            }
        });
    }

    if (franchiseForm) {
        franchiseForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const name = document.getElementById('fname').value;
            const mobile = document.getElementById('fmobile').value;

            alert(`Thank you ${name}! Your partnership inquiry has been submitted successfully. Our team will contact you shortly at ${mobile}.`);

            franchiseForm.reset();
            if (franchiseModal) franchiseModal.classList.remove('active');
            lenis.start();
        });
    }


    // ==============================================
    // 10. GALLERY LIGHTBOX MODAL (#gallery)
    // ==============================================
    const lightboxModal = document.getElementById('lightbox-modal');
    const lightboxImg = document.getElementById('lightbox-img');
    const lightboxTitle = document.getElementById('lightbox-title');
    const lightboxDesc = document.getElementById('lightbox-desc');
    const lightboxCloseBtn = document.getElementById('lightbox-close');
    const galleryItems = document.querySelectorAll('.gallery-item');

    galleryItems.forEach(item => {
        item.addEventListener('click', () => {
            const imgSrc = item.getAttribute('data-guest-img');
            const title = item.getAttribute('data-guest-title');
            const caption = item.getAttribute('data-guest-caption');

            if (lightboxImg) lightboxImg.src = imgSrc;
            if (lightboxTitle) lightboxTitle.textContent = title || 'Renowned Guest Visit';
            if (lightboxDesc) lightboxDesc.textContent = caption || 'Memorable moment at Mouzy outlet.';

            if (lightboxModal) {
                lightboxModal.classList.add('active');
                lightboxModal.setAttribute('aria-hidden', 'false');
            }
            lenis.stop();
        });
    });

    function closeLightbox() {
        if (lightboxModal) {
            lightboxModal.classList.remove('active');
            lightboxModal.setAttribute('aria-hidden', 'true');
        }
        lenis.start();
    }

    if (lightboxCloseBtn) {
        lightboxCloseBtn.addEventListener('click', closeLightbox);
    }

    if (lightboxModal) {
        lightboxModal.addEventListener('click', (e) => {
            if (e.target === lightboxModal) {
                closeLightbox();
            }
        });
    }

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && lightboxModal && lightboxModal.classList.contains('active')) {
            closeLightbox();
        }
    });

    // Dynamic Year in Footer
    const yearEl = document.getElementById('year');
    if (yearEl) yearEl.textContent = new Date().getFullYear();

});