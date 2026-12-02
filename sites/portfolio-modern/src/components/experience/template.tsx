import './style.css';

export interface TemplateProps {
    experienceEyebrow?: string;
    experienceTitle?: string;
    workExperienceTitle?: string;
    job1Date?: string;
    job1Title?: string;
    job1Company?: string;
    /**
     * @control textarea
     */
    job1Description?: string;
    job2Date?: string;
    job2Title?: string;
    job2Company?: string;
    /**
     * @control textarea
     */
    job2Description?: string;
    job3Date?: string;
    job3Title?: string;
    job3Company?: string;
    /**
     * @control textarea
     */
    job3Description?: string;
    educationTitle?: string;
    education1Date?: string;
    education1Title?: string;
    education1School?: string;
    /**
     * @control textarea
     */
    education1Description?: string;
    education2Date?: string;
    education2Title?: string;
    education2School?: string;
    /**
     * @control textarea
     */
    education2Description?: string;
    philosophyTitle?: string;
    /**
     * @control html
     */
    philosophyQuote?: string;
}

export function Template({
    experienceEyebrow = '03 / Career Journey',
    experienceTitle = 'Experience & Education',
    workExperienceTitle = 'Work Experience',
    job1Date = '2022 — PRESENT',
    job1Title = 'Senior Frontend Developer',
    job1Company = 'Digital Studio · London',
    job1Description = 'Leading front-end development, building reusable interfaces, and collaborating with designers to deliver polished digital products.',
    job2Date = '2019 — 2022',
    job2Title = 'UI / UX Developer',
    job2Company = 'PixelWorks · Remote',
    job2Description = 'Designed and developed responsive web experiences, design systems, and interactive prototypes for international clients.',
    job3Date = '2017 — 2019',
    job3Title = 'Junior Web Designer',
    job3Company = 'Creative Lab · Manchester',
    job3Description = 'Created visual concepts, landing pages, and marketing websites while developing a strong foundation in front-end technologies.',
    educationTitle = 'Education',
    education1Date = '2014 — 2017',
    education1Title = 'BSc in Computer Science',
    education1School = 'University of Manchester',
    education1Description = 'Focused on software engineering, human-computer interaction, and web technologies.',
    education2Date = '2020',
    education2Title = 'Advanced UI Design',
    education2School = 'Online Professional Program',
    education2Description = 'Further study in interface systems, prototyping, accessibility, and design thinking.',
    philosophyTitle = 'My Philosophy',
    philosophyQuote = '"Great digital products happen when thoughtful design meets purposeful engineering."',
}: TemplateProps) {
    return (
        <section id="experience" className="mkl:relative mkl:z-10 mkl:bg-white/90 mkl:py-24 mkl:backdrop-blur-sm">
            <div data-mkl-reveal className="mkl:mx-auto mkl:max-w-[1200px] mkl:px-6">
                <p className="mkl:text-xs mkl:font-bold mkl:uppercase mkl:tracking-[0.2em] mkl:text-violet-600">{experienceEyebrow}</p>
                <h2 className="mkl:mt-4 mkl:text-4xl mkl:font-extrabold mkl:tracking-tight mkl:sm:text-5xl">{experienceTitle}<span className="mkl:text-violet-600">.</span></h2>

                <div className="mkl:mt-14 mkl:grid mkl:gap-12 mkl:md:grid-cols-2">
                    <div>
                        <h3 className="mkl:mb-7 mkl:flex mkl:items-center mkl:gap-3 mkl:text-lg mkl:font-extrabold"><span className="mkl:flex mkl:h-9 mkl:w-9 mkl:items-center mkl:justify-center mkl:rounded-xl mkl:bg-violet-100 mkl:text-violet-700">↗</span> {workExperienceTitle}</h3>
                        <div className="mkl:space-y-8 mkl:border-l-2 mkl:border-violet-100 mkl:pl-6">
                            <div className="mkl:group mkl:relative">
                                <span className="mkl:absolute mkl:-left-[31px] mkl:top-1 mkl:h-3 mkl:w-3 mkl:rounded-full mkl:border-2 mkl:border-violet-500 mkl:bg-white mkl:transition-transform mkl:group-hover:scale-150 mkl:group-hover:bg-violet-500" />
                                <p className="mkl:text-xs mkl:font-bold mkl:text-violet-600">{job1Date}</p>
                                <h4 className="mkl:mt-2 mkl:text-base mkl:font-extrabold">{job1Title}</h4>
                                <p className="mkl:mt-1 mkl:text-sm mkl:text-slate-500">{job1Company}</p>
                                <p className="mkl:mt-3 mkl:text-sm mkl:leading-7 mkl:text-slate-500">{job1Description}</p>
                            </div>
                            <div className="mkl:group mkl:relative">
                                <span className="mkl:absolute mkl:-left-[31px] mkl:top-1 mkl:h-3 mkl:w-3 mkl:rounded-full mkl:border-2 mkl:border-violet-300 mkl:bg-white mkl:transition-transform mkl:group-hover:scale-150 mkl:group-hover:border-violet-500 mkl:group-hover:bg-violet-500" />
                                <p className="mkl:text-xs mkl:font-bold mkl:text-violet-600">{job2Date}</p>
                                <h4 className="mkl:mt-2 mkl:text-base mkl:font-extrabold">{job2Title}</h4>
                                <p className="mkl:mt-1 mkl:text-sm mkl:text-slate-500">{job2Company}</p>
                                <p className="mkl:mt-3 mkl:text-sm mkl:leading-7 mkl:text-slate-500">{job2Description}</p>
                            </div>
                            <div className="mkl:group mkl:relative">
                                <span className="mkl:absolute mkl:-left-[31px] mkl:top-1 mkl:h-3 mkl:w-3 mkl:rounded-full mkl:border-2 mkl:border-violet-300 mkl:bg-white mkl:transition-transform mkl:group-hover:scale-150 mkl:group-hover:border-violet-500 mkl:group-hover:bg-violet-500" />
                                <p className="mkl:text-xs mkl:font-bold mkl:text-violet-600">{job3Date}</p>
                                <h4 className="mkl:mt-2 mkl:text-base mkl:font-extrabold">{job3Title}</h4>
                                <p className="mkl:mt-1 mkl:text-sm mkl:text-slate-500">{job3Company}</p>
                                <p className="mkl:mt-3 mkl:text-sm mkl:leading-7 mkl:text-slate-500">{job3Description}</p>
                            </div>
                        </div>
                    </div>

                    <div>
                        <h3 className="mkl:mb-7 mkl:flex mkl:items-center mkl:gap-3 mkl:text-lg mkl:font-extrabold"><span className="mkl:flex mkl:h-9 mkl:w-9 mkl:items-center mkl:justify-center mkl:rounded-xl mkl:bg-blue-100 mkl:text-blue-700">✧</span> {educationTitle}</h3>
                        <div className="mkl:space-y-8 mkl:border-l-2 mkl:border-blue-100 mkl:pl-6">
                            <div className="mkl:group mkl:relative">
                                <span className="mkl:absolute mkl:-left-[31px] mkl:top-1 mkl:h-3 mkl:w-3 mkl:rounded-full mkl:border-2 mkl:border-blue-500 mkl:bg-white mkl:transition-transform mkl:group-hover:scale-150 mkl:group-hover:bg-blue-500" />
                                <p className="mkl:text-xs mkl:font-bold mkl:text-blue-600">{education1Date}</p>
                                <h4 className="mkl:mt-2 mkl:text-base mkl:font-extrabold">{education1Title}</h4>
                                <p className="mkl:mt-1 mkl:text-sm mkl:text-slate-500">{education1School}</p>
                                <p className="mkl:mt-3 mkl:text-sm mkl:leading-7 mkl:text-slate-500">{education1Description}</p>
                            </div>
                            <div className="mkl:group mkl:relative">
                                <span className="mkl:absolute mkl:-left-[31px] mkl:top-1 mkl:h-3 mkl:w-3 mkl:rounded-full mkl:border-2 mkl:border-blue-300 mkl:bg-white mkl:transition-transform mkl:group-hover:scale-150 mkl:group-hover:border-blue-500 mkl:group-hover:bg-blue-500" />
                                <p className="mkl:text-xs mkl:font-bold mkl:text-blue-600">{education2Date}</p>
                                <h4 className="mkl:mt-2 mkl:text-base mkl:font-extrabold">{education2Title}</h4>
                                <p className="mkl:mt-1 mkl:text-sm mkl:text-slate-500">{education2School}</p>
                                <p className="mkl:mt-3 mkl:text-sm mkl:leading-7 mkl:text-slate-500">{education2Description}</p>
                            </div>
                        </div>

                        <div data-mkl-tilt="4" className="mkl:mt-10 mkl:rounded-2xl mkl:bg-gradient-to-br mkl:from-blue-50 mkl:to-violet-50 mkl:p-6">
                            <p className="mkl:text-xs mkl:font-bold mkl:uppercase mkl:tracking-widest mkl:text-violet-600">{philosophyTitle}</p>
                            <p className="mkl:mt-3 mkl:text-lg mkl:font-bold mkl:leading-8 mkl:text-[#34345f]" dangerouslySetInnerHTML={{ __html: philosophyQuote }}></p>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
