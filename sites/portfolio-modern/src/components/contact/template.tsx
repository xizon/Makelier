import './style.css';

export interface TemplateProps {
    contactEyebrow?: string;
    contactTitle?: string;
    /**
     * @control textarea
     */
    contactDescription?: string;
    contactButtonLabel?: string;
    contactEmail?: string;
}

export function Template({
    contactEyebrow = '05 / Get In Touch',
    contactTitle = 'Have a project in mind?',
    contactDescription = "I'm always open to discussing new ideas, creative collaborations, and interesting opportunities.",
    contactButtonLabel = 'Say Hello',
    contactEmail = 'mailto:hello@example.com',
}: TemplateProps) {
    return (
        <section id="contact" className="mkl:relative mkl:z-10 mkl:px-6 mkl:pb-24 mkl:pt-12">
            <div data-mkl-reveal className="mkl:relative mkl:mx-auto mkl:max-w-[1200px] mkl:overflow-hidden mkl:rounded-[2rem] mkl:bg-gradient-to-br mkl:from-[#3447b8] mkl:via-[#6546c9] mkl:to-[#923fd0] mkl:px-8 mkl:py-16 mkl:text-center mkl:shadow-2xl mkl:shadow-violet-200/70 mkl:sm:px-16 mkl:sm:py-20">
                <div className="mkl:animate-[mkl-spin-slow_24s_linear_infinite] mkl:absolute mkl:-right-20 mkl:-top-32 mkl:h-72 mkl:w-72 mkl:rounded-full mkl:border mkl:border-dashed mkl:border-white/20" />
                <div className="mkl:animate-[mkl-spin-slow_24s_linear_infinite] mkl:absolute mkl:-bottom-40 mkl:-left-20 mkl:h-80 mkl:w-80 mkl:rounded-full mkl:border mkl:border-white/15" />
                <div className="mkl:relative">
                    <p className="mkl:text-xs mkl:font-bold mkl:uppercase mkl:tracking-[0.25em] mkl:text-violet-200">{contactEyebrow}</p>
                    <h2 className="mkl:mx-auto mkl:mt-5 mkl:max-w-2xl mkl:text-4xl mkl:font-extrabold mkl:leading-tight mkl:tracking-tight mkl:text-white mkl:sm:text-6xl">{contactTitle}</h2>
                    <p className="mkl:mx-auto mkl:mt-5 mkl:max-w-xl mkl:text-sm mkl:leading-7 mkl:text-violet-100 mkl:sm:text-base">{contactDescription}</p>
                    <a
                        href={contactEmail}
                        data-mkl-magnetic="0.3"
                        className="mkl:mt-9 mkl:inline-flex mkl:items-center mkl:gap-3 mkl:rounded-full mkl:bg-white mkl:px-8 mkl:py-4 mkl:text-sm mkl:font-extrabold mkl:text-violet-700 mkl:shadow-lg mkl:hover:bg-violet-50"
                    >
                        {contactButtonLabel} <span className="mkl:text-lg">↗</span>
                    </a>
                </div>
            </div>
        </section>
    );
}
