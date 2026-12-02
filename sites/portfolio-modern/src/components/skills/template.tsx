import './style.css';

export interface TemplateProps {
    skillsEyebrow?: string;
    skillsTitle?: string;
    /**
     * @control textarea
     */
    skillsDescription?: string;
    frontendSkillsTitle?: string;
    frontendSkills?: string[];
    designSkillsTitle?: string;
    designSkills?: string[];
}

export function Template({
    skillsEyebrow = '04 / My Toolkit',
    skillsTitle = 'Skills',
    skillsDescription = 'A combination of creative thinking, technical knowledge, and a passion for continuous learning.',
    frontendSkillsTitle = 'Frontend',
    frontendSkills = ['HTML / CSS', 'JavaScript', 'TypeScript', 'React', 'Next.js'],
    designSkillsTitle = 'Design',
    designSkills = ['UI / UX', 'Figma', 'Prototyping', 'Design Systems'],
}: TemplateProps) {
    return (
        <section id="skills" className="mkl:relative mkl:z-10 mkl:py-14">
            <div className="mkl:mx-auto mkl:max-w-[1200px] mkl:px-6">
                <div data-mkl-reveal>
                    <p className="mkl:text-xs mkl:font-bold mkl:uppercase mkl:tracking-[0.2em] mkl:text-violet-600">{skillsEyebrow}</p>
                    <h2 className="mkl:mt-4 mkl:text-4xl mkl:font-extrabold mkl:tracking-tight mkl:sm:text-5xl">{skillsTitle}<span className="mkl:text-violet-600">.</span></h2>
                    <p className="mkl:mt-4 mkl:max-w-xl mkl:text-sm mkl:leading-7 mkl:text-slate-500">{skillsDescription}</p>
                </div>

                <div className="mkl:mt-12 mkl:grid mkl:gap-5 mkl:sm:grid-cols-2 mkl:lg:grid-cols-3">
                    <div data-mkl-reveal data-mkl-delay="0" data-mkl-tilt="5" className="mkl:rounded-2xl mkl:border mkl:border-slate-100 mkl:bg-white mkl:p-6 mkl:shadow-sm mkl:hover:shadow-lg">
                        <div className="mkl:flex mkl:h-11 mkl:w-11 mkl:items-center mkl:justify-center mkl:rounded-xl mkl:bg-blue-100 mkl:text-xl mkl:text-blue-700">◈</div>
                        <h3 className="mkl:mt-5 mkl:font-extrabold">{frontendSkillsTitle}</h3>
                        <div className="mkl:mt-4 mkl:flex mkl:flex-wrap mkl:gap-2">
                            {frontendSkills.map((skill) => (
                                <span key={skill} className="mkl:rounded-lg mkl:bg-slate-50 mkl:px-2.5 mkl:py-2 mkl:text-xs mkl:text-slate-600 mkl:transition-colors mkl:hover:bg-blue-50 mkl:hover:text-blue-700">
                                    {skill}
                                </span>
                            ))}
                        </div>
                    </div>

                    <div data-mkl-reveal data-mkl-delay="100" data-mkl-tilt="5" className="mkl:rounded-2xl mkl:border mkl:border-slate-100 mkl:bg-white mkl:p-6 mkl:shadow-sm mkl:hover:shadow-lg">
                        <div className="mkl:flex mkl:h-11 mkl:w-11 mkl:items-center mkl:justify-center mkl:rounded-xl mkl:bg-violet-100 mkl:text-xl mkl:text-violet-700">✧</div>
                        <h3 className="mkl:mt-5 mkl:font-extrabold">{designSkillsTitle}</h3>
                        <div className="mkl:mt-4 mkl:flex mkl:flex-wrap mkl:gap-2">
                            {designSkills.map((skill) => (
                                <span key={skill} className="mkl:rounded-lg mkl:bg-slate-50 mkl:px-2.5 mkl:py-2 mkl:text-xs mkl:text-slate-600 mkl:transition-colors mkl:hover:bg-violet-50 mkl:hover:text-violet-700">
                                    {skill}
                                </span>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
