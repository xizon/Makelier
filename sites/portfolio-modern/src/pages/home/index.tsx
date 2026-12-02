// Global styles
import '@/styles/tailwind.css';

// Custom styles
import './style.css';

import Navigation from '@/components/navigation';
import Hero from '@/components/hero';
import About from '@/components/about';
import Projects from '@/components/projects';
import Experience from '@/components/experience';
import Skills from '@/components/skills';
import Contact from '@/components/contact';
import Footer from '@/components/footer';


export default function HomePage() {
    return (
        <div className="mkl:relative mkl:min-h-screen mkl:bg-[#f8f9ff] mkl:font-sans mkl:text-[#25264a] mkl:selection:bg-violet-200">
            {/* Ambient background decoration */}
            <div className="mkl:bg-[radial-gradient(rgba(99,102,241,0.16)_1px,transparent_1px)] mkl:bg-[length:28px_28px] mkl:[mask-image:radial-gradient(ellipse_80%_70%_at_50%_30%,#000_40%,transparent_100%)] mkl:[-webkit-mask-image:radial-gradient(ellipse_80%_70%_at_50%_30%,#000_40%,transparent_100%)] mkl:pointer-events-none mkl:fixed mkl:inset-0 mkl:z-0" />
            <div
                data-mkl-parallax="25"
                className="mkl:animate-[mkl-float-slow_14s_ease-in-out_infinite] mkl:pointer-events-none mkl:fixed mkl:-right-32 mkl:-top-32 mkl:z-0 mkl:h-[540px] mkl:w-[540px] mkl:rounded-full mkl:bg-violet-400/20 mkl:blur-[120px] mkl:transition-[margin] mkl:duration-700 mkl:ease-out"
            />
            <div
                data-mkl-parallax="-20"
                className="mkl:animate-[mkl-float-reverse_18s_ease-in-out_infinite] mkl:pointer-events-none mkl:fixed mkl:-bottom-40 mkl:-left-32 mkl:z-0 mkl:h-[520px] mkl:w-[520px] mkl:rounded-full mkl:bg-blue-400/20 mkl:blur-[120px] mkl:transition-[margin] mkl:duration-700 mkl:ease-out"
            />
            <div
                data-mkl-parallax="15"
                className="mkl:animate-[mkl-float-slow_14s_ease-in-out_infinite] mkl:pointer-events-none mkl:fixed mkl:left-1/2 mkl:top-1/3 mkl:z-0 mkl:h-[360px] mkl:w-[360px] mkl:-translate-x-1/2 mkl:rounded-full mkl:bg-fuchsia-300/15 mkl:blur-[110px]"
            />

            <Navigation />
            <Hero />
            <About />
            <Projects />
            <Experience />
            <Skills />
            <Contact />
            <Footer brandName='Makelier' />
        </div>
    );
}
