import './style.css';

export interface TemplateProps {
    aboutEyebrow?: string;
    aboutTitleLine1?: string;
    aboutTitleLine2?: string;
    /**
     * @control textarea
     */
    aboutParagraph1?: string;
    /**
     * @control textarea
     */
    aboutParagraph2?: string;
}

export function Template({
    aboutEyebrow = '01 / About Me',
    aboutTitleLine1 = 'A little bit',
    aboutTitleLine2 = 'about myself.',
    aboutParagraph1 = 'I’m a multidisciplinary developer who enjoys bringing ideas to life through design and technology. I care about the details — from the first sketch to the final interaction.',
    aboutParagraph2 = 'My work sits at the intersection of user experience, visual design, and front-end engineering. I enjoy solving complex problems, exploring emerging technologies, and building products that are both useful and delightful.',
}: TemplateProps) {
    return (
        <section id="about" className="mkl:relative mkl:z-10 mkl:bg-white/90 mkl:py-24 mkl:backdrop-blur-sm">
            <div data-mkl-reveal className="mkl:mx-auto mkl:grid mkl:max-w-[1200px] mkl:gap-12 mkl:px-6 mkl:md:grid-cols-[0.8fr_1.2fr]">
                <div>
                    <p className="mkl:text-xs mkl:font-bold mkl:uppercase mkl:tracking-[0.2em] mkl:text-violet-600">{aboutEyebrow}</p>
                    <h2 className="mkl:mt-5 mkl:text-4xl mkl:font-extrabold mkl:leading-tight mkl:tracking-tight mkl:sm:text-5xl">
                        {aboutTitleLine1}<br />
                        <span className="mkl:text-violet-600">{aboutTitleLine2}</span>
                    </h2>
                </div>

                <div>
                    <p className="mkl:text-lg mkl:leading-9 mkl:text-slate-600" dangerouslySetInnerHTML={{ __html: aboutParagraph1 }}>
                    </p>
                    <p className="mkl:mt-5 mkl:text-base mkl:leading-8 mkl:text-slate-500" dangerouslySetInnerHTML={{ __html: aboutParagraph2 }}>
                    </p>
                </div>
            </div>
        </section>
    );
}
