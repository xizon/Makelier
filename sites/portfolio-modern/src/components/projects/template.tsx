import './style.css';

export interface TemplateProps {
    projectsEyebrow?: string;
    projectsTitle?: string;
    /**
     * @control textarea
     */
    projectsDescription?: string;
    filterAllLabel?: string;
    filterProductLabel?: string;
    filterCreativeLabel?: string;
    filterExperimentLabel?: string;
    /**
     * @control radio
     */
    project1Category?: 'product' | 'creative' | 'experiment';
    project1Badge?: string;
    project1Title?: string;
    /**
     * @control textarea
     */
    project1Description?: string;
    project1Tag1?: string;
    project1Tag2?: string;
    project1Tag3?: string;
    /**
     * @control radio
     */
    project2Category?: 'product' | 'creative' | 'experiment';
    project2Badge?: string;
    project2Title?: string;
    /**
     * @control textarea
     */
    project2Description?: string;
    project2Tag1?: string;
    project2Tag2?: string;
    project2Tag3?: string;
    /**
     * @control radio
     */
    project3Category?: 'product' | 'creative' | 'experiment';
    project3Badge?: string;
    project3Title?: string;
    /**
     * @control textarea
     */
    project3Description?: string;
    project3Tag1?: string;
    project3Tag2?: string;
    project3Tag3?: string;
    project3PreviewTitle?: string;
    project3PreviewBadge?: string;
    /**
     * @control radio
     */
    project4Category?: 'product' | 'creative' | 'experiment';
    project4Badge?: string;
    project4Title?: string;
    /**
     * @control textarea
     */
    project4Description?: string;
    project4Tag1?: string;
    project4Tag2?: string;
    project4Tag3?: string;
    project4VisualLabel?: string;
}

export function Template({
    projectsEyebrow = '02 / Selected Work',
    projectsTitle = 'Featured Projects',
    projectsDescription = "A selection of things I've designed and built.",
    filterAllLabel = 'All',
    filterProductLabel = 'Product',
    filterCreativeLabel = 'Creative',
    filterExperimentLabel = 'Experiment',
    project1Category = 'product',
    project1Badge = 'UI Design',
    project1Title = 'Product 1',
    project1Description = 'This is the description text for the work; feel free to express yourself as you wish..',
    project1Tag1 = 'UI Design',
    project1Tag2 = 'React',
    project1Tag3 = 'Dashboard',
    project2Category = 'creative',
    project2Badge = 'Software',
    project2Title = 'Product 2',
    project2Description = 'This is the description text for the work; feel free to express yourself as you wish..',
    project2Tag1 = 'Branding',
    project2Tag2 = 'Three.js',
    project2Tag3 = 'Animation',
    project3Category = 'product',
    project3Badge = 'UI Design',
    project3Title = 'Product 3',
    project3Description = 'This is the description text for the work; feel free to express yourself as you wish..',
    project3Tag1 = 'TypeScript',
    project3Tag2 = 'Next.js',
    project3Tag3 = 'UX',
    project3PreviewTitle = 'TaskFlow',
    project3PreviewBadge = 'MY WORKSPACE',
    project4Category = 'experiment',
    project4Badge = 'Web Development',
    project4Title = 'Product',
    project4Description = 'This is the description text for the work; feel free to express yourself as you wish..',
    project4Tag1 = 'AI',
    project4Tag2 = 'RAG',
    project4Tag3 = 'Node.js',
    project4VisualLabel = 'AI',
}: TemplateProps) {
    return (
        <section id="projects" className="mkl:relative mkl:z-10 mkl:py-24">
            <div className="mkl:mx-auto mkl:max-w-[1200px] mkl:px-6">
                <div data-mkl-reveal className="mkl:flex mkl:flex-col mkl:justify-between mkl:gap-5 mkl:sm:flex-row mkl:sm:items-end">
                    <div>
                        <p className="mkl:text-xs mkl:font-bold mkl:uppercase mkl:tracking-[0.2em] mkl:text-violet-600">{projectsEyebrow}</p>
                        <h2 className="mkl:mt-4 mkl:text-4xl mkl:font-extrabold mkl:tracking-tight mkl:sm:text-5xl">{projectsTitle}<span className="mkl:text-violet-600">.</span></h2>
                        <p className="mkl:mt-4 mkl:text-sm mkl:text-slate-500">{projectsDescription}</p>
                    </div>

                    {/* Category filter tabs */}
                    <div className="mkl:flex mkl:flex-wrap mkl:items-center mkl:gap-2">
                        <button type="button" data-mkl-filter="all" className="mkl:cursor-pointer mkl:rounded-full mkl:bg-violet-600 mkl:px-4 mkl:py-2 mkl:text-xs mkl:font-bold mkl:text-white mkl:shadow-md mkl:transition-all">
                            {filterAllLabel}
                        </button>
                        <button type="button" data-mkl-filter="product" className="mkl:cursor-pointer mkl:rounded-full mkl:bg-white mkl:px-4 mkl:py-2 mkl:text-xs mkl:font-bold mkl:text-slate-600 mkl:transition-all mkl:hover:text-violet-600">
                            {filterProductLabel}
                        </button>
                        <button type="button" data-mkl-filter="creative" className="mkl:cursor-pointer mkl:rounded-full mkl:bg-white mkl:px-4 mkl:py-2 mkl:text-xs mkl:font-bold mkl:text-slate-600 mkl:transition-all mkl:hover:text-violet-600">
                            {filterCreativeLabel}
                        </button>
                        <button type="button" data-mkl-filter="experiment" className="mkl:cursor-pointer mkl:rounded-full mkl:bg-white mkl:px-4 mkl:py-2 mkl:text-xs mkl:font-bold mkl:text-slate-600 mkl:transition-all mkl:hover:text-violet-600">
                            {filterExperimentLabel}
                        </button>
                    </div>
                </div>

                <div className="mkl:mt-12 mkl:grid mkl:grid-cols-1 mkl:gap-6 mkl:sm:grid-cols-2 mkl:lg:grid-cols-3">
                    {/* Project 01 */}
                    <article
                        data-mkl-reveal
                        data-mkl-delay="0"
                        data-mkl-tilt="5"
                        data-mkl-category={project1Category}
                        className="mkl:group mkl:overflow-hidden mkl:rounded-[2rem] mkl:border mkl:border-slate-100 mkl:bg-white mkl:shadow-sm mkl:transition-all mkl:duration-300 mkl:hover:shadow-xl mkl:hover:shadow-violet-100"
                    >
                        <div className="mkl:relative mkl:flex mkl:aspect-[16/10] mkl:items-center mkl:justify-center mkl:overflow-hidden mkl:bg-gradient-to-br mkl:from-blue-100 mkl:to-violet-200 mkl:p-5">
                            <div className="mkl:w-full mkl:max-w-[330px] mkl:rounded-2xl mkl:border mkl:border-white/80 mkl:bg-white/80 mkl:p-5 mkl:shadow-2xl mkl:backdrop-blur-xl mkl:transition-transform mkl:duration-500 mkl:group-hover:scale-105">
                                <div className="mkl:flex mkl:gap-1.5"><span className="mkl:h-2 mkl:w-2 mkl:rounded-full mkl:bg-rose-400" /><span className="mkl:h-2 mkl:w-2 mkl:rounded-full mkl:bg-amber-400" /><span className="mkl:h-2 mkl:w-2 mkl:rounded-full mkl:bg-emerald-400" /></div>
                                <div className="mkl:mt-5 mkl:h-3 mkl:w-2/3 mkl:rounded-full mkl:bg-violet-200" />
                                <div className="mkl:mt-3 mkl:h-2 mkl:w-full mkl:rounded-full mkl:bg-slate-100" />
                                <div className="mkl:mt-2 mkl:h-2 mkl:w-4/5 mkl:rounded-full mkl:bg-slate-100" />
                                <div className="mkl:mt-6 mkl:grid mkl:grid-cols-3 mkl:gap-2"><div className="mkl:h-16 mkl:rounded-lg mkl:bg-blue-100" /><div className="mkl:h-16 mkl:rounded-lg mkl:bg-violet-100" /><div className="mkl:h-16 mkl:rounded-lg mkl:bg-fuchsia-100" /></div>
                            </div>
                            <span className="mkl:absolute mkl:right-5 mkl:top-5 mkl:rounded-full mkl:bg-white/70 mkl:px-3 mkl:py-1 mkl:text-[10px] mkl:font-bold mkl:text-violet-700">{project1Badge}</span>
                        </div>
                        <div className="mkl:p-6">
                            <div className="mkl:flex mkl:items-center mkl:justify-between mkl:gap-2">
                                <h3 className="mkl:text-xl mkl:font-extrabold">{project1Title}</h3>
                                <span className="mkl:text-xl mkl:text-violet-600 mkl:transition-transform mkl:group-hover:translate-x-1 mkl:group-hover:-translate-y-1">↗</span>
                            </div>
                            <p className="mkl:mt-3 mkl:text-sm mkl:leading-7 mkl:text-slate-500">{project1Description}</p>
                            <div className="mkl:mt-5 mkl:flex mkl:flex-wrap mkl:gap-2">
                                <span className="mkl:rounded-full mkl:bg-blue-50 mkl:px-3 mkl:py-1.5 mkl:text-[10px] mkl:font-semibold mkl:text-blue-700">{project1Tag1}</span>
                                <span className="mkl:rounded-full mkl:bg-violet-50 mkl:px-3 mkl:py-1.5 mkl:text-[10px] mkl:font-semibold mkl:text-violet-700">{project1Tag2}</span>
                                <span className="mkl:rounded-full mkl:bg-fuchsia-50 mkl:px-3 mkl:py-1.5 mkl:text-[10px] mkl:font-semibold mkl:text-fuchsia-700">{project1Tag3}</span>
                            </div>
                        </div>
                    </article>

                    {/* Project 02 */}
                    <article
                        data-mkl-reveal
                        data-mkl-delay="100"
                        data-mkl-tilt="5"
                        data-mkl-category={project2Category}
                        className="mkl:group mkl:overflow-hidden mkl:rounded-[2rem] mkl:border mkl:border-slate-100 mkl:bg-white mkl:shadow-sm mkl:transition-all mkl:duration-300 mkl:hover:shadow-xl mkl:hover:shadow-violet-100"
                    >
                        <div className="mkl:relative mkl:flex mkl:aspect-[16/10] mkl:items-center mkl:justify-center mkl:overflow-hidden mkl:bg-gradient-to-br mkl:from-fuchsia-100 mkl:to-purple-200 mkl:p-5">
                            <div className="mkl:relative mkl:flex mkl:h-40 mkl:w-40 mkl:items-center mkl:justify-center mkl:rounded-full mkl:bg-gradient-to-br mkl:from-fuchsia-500 mkl:to-violet-700 mkl:shadow-2xl mkl:shadow-violet-400/40 mkl:transition-transform mkl:duration-500 mkl:group-hover:rotate-12 mkl:group-hover:scale-110">
                                <div className="mkl:absolute mkl:inset-5 mkl:rounded-full mkl:border mkl:border-white/30" />
                                <span className="mkl:text-6xl mkl:font-black mkl:text-white">S.</span>
                            </div>
                            <span className="mkl:absolute mkl:right-5 mkl:top-5 mkl:rounded-full mkl:bg-white/70 mkl:px-3 mkl:py-1 mkl:text-[10px] mkl:font-bold mkl:text-fuchsia-700">{project2Badge}</span>
                        </div>
                        <div className="mkl:p-6">
                            <div className="mkl:flex mkl:items-center mkl:justify-between mkl:gap-2">
                                <h3 className="mkl:text-xl mkl:font-extrabold">{project2Title}</h3>
                                <span className="mkl:text-xl mkl:text-violet-600 mkl:transition-transform mkl:group-hover:translate-x-1 mkl:group-hover:-translate-y-1">↗</span>
                            </div>
                            <p className="mkl:mt-3 mkl:text-sm mkl:leading-7 mkl:text-slate-500">{project2Description}</p>
                            <div className="mkl:mt-5 mkl:flex mkl:flex-wrap mkl:gap-2">
                                <span className="mkl:rounded-full mkl:bg-blue-50 mkl:px-3 mkl:py-1.5 mkl:text-[10px] mkl:font-semibold mkl:text-blue-700">{project2Tag1}</span>
                                <span className="mkl:rounded-full mkl:bg-violet-50 mkl:px-3 mkl:py-1.5 mkl:text-[10px] mkl:font-semibold mkl:text-violet-700">{project2Tag2}</span>
                                <span className="mkl:rounded-full mkl:bg-fuchsia-50 mkl:px-3 mkl:py-1.5 mkl:text-[10px] mkl:font-semibold mkl:text-fuchsia-700">{project2Tag3}</span>
                            </div>
                        </div>
                    </article>

                    {/* Project 03 */}
                    <article
                        data-mkl-reveal
                        data-mkl-delay="200"
                        data-mkl-tilt="5"
                        data-mkl-category={project3Category}
                        className="mkl:group mkl:overflow-hidden mkl:rounded-[2rem] mkl:border mkl:border-slate-100 mkl:bg-white mkl:shadow-sm mkl:transition-all mkl:duration-300 mkl:hover:shadow-xl mkl:hover:shadow-violet-100"
                    >
                        <div className="mkl:relative mkl:flex mkl:aspect-[16/10] mkl:items-center mkl:justify-center mkl:overflow-hidden mkl:bg-gradient-to-br mkl:from-cyan-100 mkl:to-blue-200 mkl:p-5">
                            <div className="mkl:w-full mkl:max-w-[300px] mkl:rounded-2xl mkl:bg-white mkl:p-5 mkl:shadow-2xl mkl:transition-transform mkl:duration-500 mkl:group-hover:-rotate-2">
                                <div className="mkl:flex mkl:items-center mkl:justify-between"><span className="mkl:text-sm mkl:font-extrabold">{project3PreviewTitle}</span><span className="mkl:rounded-full mkl:bg-blue-100 mkl:px-2 mkl:py-1 mkl:text-[9px] mkl:font-bold mkl:text-blue-700">{project3PreviewBadge}</span></div>
                                <div className="mkl:mt-5 mkl:space-y-3">
                                    <div className="mkl:flex mkl:items-center mkl:gap-3"><span className="mkl:h-4 mkl:w-4 mkl:rounded-md mkl:border-2 mkl:border-blue-400" /><span className="mkl:h-2 mkl:flex-1 mkl:rounded-full mkl:bg-slate-200" /></div>
                                    <div className="mkl:flex mkl:items-center mkl:gap-3"><span className="mkl:flex mkl:h-4 mkl:w-4 mkl:items-center mkl:justify-center mkl:rounded-md mkl:bg-violet-500 mkl:text-[9px] mkl:text-white">✓</span><span className="mkl:h-2 mkl:w-3/4 mkl:rounded-full mkl:bg-slate-100" /></div>
                                    <div className="mkl:flex mkl:items-center mkl:gap-3"><span className="mkl:h-4 mkl:w-4 mkl:rounded-md mkl:border-2 mkl:border-blue-400" /><span className="mkl:h-2 mkl:w-5/6 mkl:rounded-full mkl:bg-slate-200" /></div>
                                </div>
                            </div>
                            <span className="mkl:absolute mkl:right-5 mkl:top-5 mkl:rounded-full mkl:bg-white/70 mkl:px-3 mkl:py-1 mkl:text-[10px] mkl:font-bold mkl:text-blue-700">{project3Badge}</span>
                        </div>
                        <div className="mkl:p-6">
                            <div className="mkl:flex mkl:items-center mkl:justify-between mkl:gap-2">
                                <h3 className="mkl:text-xl mkl:font-extrabold">{project3Title}</h3>
                                <span className="mkl:text-xl mkl:text-violet-600 mkl:transition-transform mkl:group-hover:translate-x-1 mkl:group-hover:-translate-y-1">↗</span>
                            </div>
                            <p className="mkl:mt-3 mkl:text-sm mkl:leading-7 mkl:text-slate-500">{project3Description}</p>
                            <div className="mkl:mt-5 mkl:flex mkl:flex-wrap mkl:gap-2">
                                <span className="mkl:rounded-full mkl:bg-blue-50 mkl:px-3 mkl:py-1.5 mkl:text-[10px] mkl:font-semibold mkl:text-blue-700">{project3Tag1}</span>
                                <span className="mkl:rounded-full mkl:bg-violet-50 mkl:px-3 mkl:py-1.5 mkl:text-[10px] mkl:font-semibold mkl:text-violet-700">{project3Tag2}</span>
                                <span className="mkl:rounded-full mkl:bg-fuchsia-50 mkl:px-3 mkl:py-1.5 mkl:text-[10px] mkl:font-semibold mkl:text-fuchsia-700">{project3Tag3}</span>
                            </div>
                        </div>
                    </article>

                    {/* Project 04 */}
                    <article
                        data-mkl-reveal
                        data-mkl-delay="300"
                        data-mkl-tilt="5"
                        data-mkl-category={project4Category}
                        className="mkl:group mkl:overflow-hidden mkl:rounded-[2rem] mkl:border mkl:border-slate-100 mkl:bg-white mkl:shadow-sm mkl:transition-all mkl:duration-300 mkl:hover:shadow-xl mkl:hover:shadow-violet-100"
                    >
                        <div className="mkl:relative mkl:flex mkl:aspect-[16/10] mkl:items-center mkl:justify-center mkl:overflow-hidden mkl:bg-gradient-to-br mkl:from-indigo-100 mkl:to-purple-200 mkl:p-5">
                            <div className="mkl:relative mkl:flex mkl:h-40 mkl:w-40 mkl:items-center mkl:justify-center mkl:rounded-[2.5rem] mkl:bg-gradient-to-br mkl:from-indigo-500 mkl:to-purple-700 mkl:shadow-2xl mkl:shadow-indigo-400/40 mkl:transition-transform mkl:duration-500 mkl:group-hover:rotate-6">
                                <span className="mkl:text-6xl mkl:font-black mkl:text-white">{project4VisualLabel}</span>
                                <span className="mkl:absolute mkl:-right-3 mkl:-top-3 mkl:flex mkl:h-12 mkl:w-12 mkl:items-center mkl:justify-center mkl:rounded-2xl mkl:bg-white mkl:text-xl mkl:shadow-lg">✧</span>
                            </div>
                            <span className="mkl:absolute mkl:right-5 mkl:top-5 mkl:rounded-full mkl:bg-white/70 mkl:px-3 mkl:py-1 mkl:text-[10px] mkl:font-bold mkl:text-indigo-700">{project4Badge}</span>
                        </div>
                        <div className="mkl:p-6">
                            <div className="mkl:flex mkl:items-center mkl:justify-between mkl:gap-2">
                                <h3 className="mkl:text-xl mkl:font-extrabold">{project4Title}</h3>
                                <span className="mkl:text-xl mkl:text-violet-600 mkl:transition-transform mkl:group-hover:translate-x-1 mkl:group-hover:-translate-y-1">↗</span>
                            </div>
                            <p className="mkl:mt-3 mkl:text-sm mkl:leading-7 mkl:text-slate-500">{project4Description}</p>
                            <div className="mkl:mt-5 mkl:flex mkl:flex-wrap mkl:gap-2">
                                <span className="mkl:rounded-full mkl:bg-blue-50 mkl:px-3 mkl:py-1.5 mkl:text-[10px] mkl:font-semibold mkl:text-blue-700">{project4Tag1}</span>
                                <span className="mkl:rounded-full mkl:bg-violet-50 mkl:px-3 mkl:py-1.5 mkl:text-[10px] mkl:font-semibold mkl:text-violet-700">{project4Tag2}</span>
                                <span className="mkl:rounded-full mkl:bg-fuchsia-50 mkl:px-3 mkl:py-1.5 mkl:text-[10px] mkl:font-semibold mkl:text-fuchsia-700">{project4Tag3}</span>
                            </div>
                        </div>
                    </article>
                </div>
            </div>
        </section>
    );
}
