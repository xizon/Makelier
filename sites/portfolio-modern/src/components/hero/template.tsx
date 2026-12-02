import './style.css';

export interface TemplateProps {
    profileCode?: string;
    profileBadge?: string;
    profileInitials?: string;
    profileName?: string;
    profileRole?: string;
    /**
     * @control number
     */
    experienceYears?: number;
    /**
     * @control number
     */
    projectsCount?: number;
    /**
     * @control number
     */
    clientsCount?: number;
    experienceLabel?: string;
    projectsStatLabel?: string;
    clientsStatLabel?: string;
    availabilityText?: string;
    heroEyebrow?: string;
    heroTitle?: string;
    heroTitleAccent?: string;
    /**
     * @control textarea
     */
    heroDescription?: string;
    primaryButtonLabel?: string;
    primaryButtonUrl?: string;
    secondaryButtonLabel?: string;
    secondaryButtonUrl?: string;
    avatarLabel1?: string;
    avatarLabel2?: string;
    avatarLabel3?: string;
    locationCaption?: string;
    locationText?: string;
}

export function Template({
    profileCode = 'PROFILE / 001',
    profileBadge = 'CREATIVE MIND',
    profileInitials = 'AM',
    profileName = 'Freelancer',
    profileRole = 'Creative Developer & UI Engineer',
    experienceYears = 8,
    projectsCount = 42,
    clientsCount = 18,
    experienceLabel = 'YEARS EXP.',
    projectsStatLabel = 'PROJECTS',
    clientsStatLabel = 'CLIENTS',
    availabilityText = 'AVAILABLE FOR SELECT PROJECTS',
    heroEyebrow = "Hello, I'm Freelancer",
    heroTitle = 'I build digital',
    heroTitleAccent = 'experiences.',
    heroDescription = 'Creative developer and UI engineer focused on crafting thoughtful interfaces, interactive websites, and digital products that make technology feel human.',
    primaryButtonLabel = 'Explore My Work',
    primaryButtonUrl = '#projects',
    secondaryButtonLabel = 'More About Me',
    secondaryButtonUrl = '#about',
    avatarLabel1 = 'UI',
    avatarLabel2 = 'UX',
    avatarLabel3 = 'DEV',
    locationCaption = 'Design-minded developer',
    locationText = 'Based in London, UK',
}: TemplateProps) {
    return (
        <section
            id="home"
            className="mkl:relative mkl:z-10 mkl:mx-auto mkl:grid mkl:max-w-[1200px] mkl:grid-cols-1 mkl:items-center mkl:gap-14 mkl:px-6 mkl:pb-24 mkl:pt-24 mkl:lg:grid-cols-[0.85fr_1.15fr] mkl:lg:gap-20 mkl:lg:pb-32 mkl:lg:pt-32"
        >
            {/* Left: Profile Card */}
            <div
                data-mkl-reveal
                data-mkl-delay="150"
                className="mkl:relative mkl:mx-auto mkl:w-full mkl:max-w-[420px]"
            >
                <div className="mkl:animate-[mkl-float-slow_14s_ease-in-out_infinite] mkl:absolute mkl:-inset-5 mkl:rounded-[3rem] mkl:bg-gradient-to-br mkl:from-blue-200/70 mkl:via-violet-200/60 mkl:to-fuchsia-200/70 mkl:blur-2xl" />

                <div
                    data-mkl-tilt="8"
                    className="mkl:relative mkl:overflow-hidden mkl:rounded-[2rem] mkl:border mkl:border-white mkl:bg-gradient-to-br mkl:from-[#dfe8ff] mkl:via-[#e9e3ff] mkl:to-[#f4e5ff] mkl:p-6 mkl:shadow-2xl mkl:shadow-violet-200/50"
                >
                    <div className="mkl:flex mkl:items-center mkl:justify-between">
                        <span className="mkl:text-xs mkl:font-bold mkl:tracking-widest mkl:text-violet-500">
                            {profileCode}
                        </span>
                        <span className="mkl:rounded-full mkl:bg-white/70 mkl:px-3 mkl:py-1 mkl:text-[10px] mkl:font-semibold mkl:text-violet-700">
                            {profileBadge}
                        </span>
                    </div>

                    <div className="mkl:relative mkl:mx-auto mkl:mt-10 mkl:flex mkl:aspect-square mkl:max-w-[290px] mkl:items-center mkl:justify-center mkl:overflow-hidden mkl:rounded-full mkl:bg-gradient-to-br mkl:from-blue-500 mkl:via-violet-500 mkl:to-fuchsia-500 mkl:shadow-xl mkl:shadow-violet-300/50">
                        <div className="mkl:animate-[mkl-spin-slow_24s_linear_infinite] mkl:absolute mkl:inset-4 mkl:rounded-full mkl:border mkl:border-dashed mkl:border-white/40" />
                        <div className="mkl:absolute mkl:inset-10 mkl:rounded-full mkl:border mkl:border-white/20" />

                        <span className="mkl:relative mkl:select-none mkl:text-[120px] mkl:font-black mkl:tracking-tighter mkl:text-white/90">
                            {profileInitials}
                        </span>

                        <div className="mkl:absolute mkl:bottom-7 mkl:right-7 mkl:flex mkl:h-14 mkl:w-14 mkl:items-center mkl:justify-center mkl:rounded-2xl mkl:border mkl:border-white/50 mkl:bg-white/20 mkl:text-2xl mkl:text-white mkl:backdrop-blur-lg">
                            #
                        </div>
                    </div>

                    <div className="mkl:mt-8 mkl:text-center">
                        <h2 className="mkl:text-2xl mkl:font-extrabold mkl:tracking-tight">
                            {profileName}
                        </h2>
                        <p className="mkl:mt-1 mkl:text-sm mkl:text-violet-700">
                            {profileRole}
                        </p>
                    </div>

                    <div className="mkl:mt-7 mkl:grid mkl:grid-cols-3 mkl:gap-2 mkl:border-t mkl:border-violet-200/70 mkl:pt-5">
                        <div className="mkl:text-center">
                            <p
                                data-mkl-count={experienceYears}
                                data-mkl-pad="true"
                                data-mkl-suffix="+"
                                className="mkl:text-xl mkl:font-extrabold"
                            >
                                {String(experienceYears).padStart(2, '0')}+
                            </p>
                            <p className="mkl:mt-1 mkl:text-[10px] mkl:text-slate-500">
                                {experienceLabel}
                            </p>
                        </div>

                        <div className="mkl:border-x mkl:border-violet-200/70 mkl:text-center">
                            <p data-mkl-count={projectsCount} className="mkl:text-xl mkl:font-extrabold">
                                {projectsCount}
                            </p>
                            <p className="mkl:mt-1 mkl:text-[10px] mkl:text-slate-500">
                                {projectsStatLabel}
                            </p>
                        </div>

                        <div className="mkl:text-center">
                            <p data-mkl-count={clientsCount} className="mkl:text-xl mkl:font-extrabold">
                                {clientsCount}
                            </p>
                            <p className="mkl:mt-1 mkl:text-[10px] mkl:text-slate-500">
                                {clientsStatLabel}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Floating Badge: Left */}
                <div className="mkl:animate-[mkl-float-slow_14s_ease-in-out_infinite] mkl:absolute mkl:-left-8 mkl:top-24 mkl:hidden mkl:rounded-2xl mkl:border mkl:border-white mkl:bg-white/90 mkl:px-4 mkl:py-3 mkl:shadow-xl mkl:shadow-violet-100 mkl:backdrop-blur-md mkl:sm:block">
                    <span className="mkl:text-xl">✦</span>
                </div>

                {/* Floating Badge: Right */}
                <div className="mkl:animate-[mkl-float-reverse_18s_ease-in-out_infinite] mkl:absolute mkl:-right-5 mkl:bottom-24 mkl:hidden mkl:rounded-2xl mkl:border mkl:border-white mkl:bg-white/90 mkl:px-4 mkl:py-3 mkl:shadow-xl mkl:shadow-violet-100 mkl:backdrop-blur-md mkl:sm:block">
                    <p className="mkl:mt-1 mkl:text-[10px] mkl:text-slate-500">
                        ✦
                    </p>
                </div>
            </div>

            {/* Right: Hero Content */}
            <div data-mkl-reveal>
                <div className="mkl:mb-7 mkl:inline-flex mkl:items-center mkl:gap-2 mkl:rounded-full mkl:border mkl:border-emerald-200 mkl:bg-emerald-50/90 mkl:px-4 mkl:py-2 mkl:text-xs mkl:font-semibold mkl:text-emerald-700 mkl:shadow-sm mkl:backdrop-blur-md">
                    <span className="mkl:relative mkl:flex mkl:h-2 mkl:w-2">
                        <span className="mkl:absolute mkl:inline-flex mkl:h-full mkl:w-full mkl:animate-ping mkl:rounded-full mkl:bg-emerald-400 mkl:opacity-60" />
                        <span className="mkl:relative mkl:inline-flex mkl:h-2 mkl:w-2 mkl:rounded-full mkl:bg-emerald-500" />
                    </span>
                    {availabilityText}
                </div>

                <p className="mkl:mb-5 mkl:text-sm mkl:font-semibold mkl:uppercase mkl:tracking-[0.2em] mkl:text-violet-600">
                    {heroEyebrow}
                </p>

                <h1 className="mkl:max-w-[760px] mkl:text-5xl mkl:font-extrabold mkl:leading-[1.12] mkl:tracking-[-0.055em] mkl:sm:text-6xl mkl:lg:text-7xl">
                    {heroTitle}
                    <span className="mkl:block mkl:bg-gradient-to-r mkl:from-blue-600 mkl:via-violet-600 mkl:to-fuchsia-500 mkl:bg-clip-text mkl:text-transparent">
                        {heroTitleAccent}
                    </span>
                </h1>

                <p className="mkl:mt-7 mkl:max-w-[570px] mkl:text-base mkl:leading-8 mkl:text-slate-500 mkl:sm:text-lg">
                    {heroDescription}
                </p>

                <div className="mkl:mt-9 mkl:flex mkl:flex-wrap mkl:items-center mkl:gap-4">
                    <a
                        href={primaryButtonUrl}
                        data-mkl-magnetic="0.28"
                        className="mkl:group mkl:inline-flex mkl:items-center mkl:rounded-full mkl:bg-gradient-to-r mkl:from-blue-600 mkl:to-violet-600 mkl:px-7 mkl:py-3.5 mkl:text-sm mkl:font-bold mkl:text-white mkl:shadow-lg mkl:shadow-violet-200 mkl:transition-all mkl:hover:-translate-y-1 mkl:hover:shadow-xl"
                    >
                        {primaryButtonLabel}
                        <span className="mkl:ml-2 mkl:inline-block mkl:transition-transform mkl:duration-300 mkl:group-hover:translate-x-1 mkl:group-hover:-translate-y-0.5">
                            ↗
                        </span>
                    </a>

                    <a
                        href={secondaryButtonUrl}
                        data-mkl-magnetic="0.2"
                        className="mkl:inline-flex mkl:items-center mkl:rounded-full mkl:border mkl:border-slate-200 mkl:bg-white/90 mkl:px-7 mkl:py-3.5 mkl:text-sm mkl:font-bold mkl:text-slate-700 mkl:backdrop-blur-md mkl:transition-all mkl:hover:border-violet-300 mkl:hover:text-violet-700"
                    >
                        {secondaryButtonLabel}
                    </a>
                </div>

                <div className="mkl:mt-12 mkl:flex mkl:items-center mkl:gap-5">
                    <div className="mkl:flex mkl:-space-x-2">
                        <div className="mkl:flex mkl:h-9 mkl:w-9 mkl:items-center mkl:justify-center mkl:rounded-full mkl:border-2 mkl:border-[#f8f9ff] mkl:bg-blue-100 mkl:text-xs mkl:font-bold mkl:text-blue-700 mkl:transition-transform mkl:hover:-translate-y-1">
                            {avatarLabel1}
                        </div>
                        <div className="mkl:flex mkl:h-9 mkl:w-9 mkl:items-center mkl:justify-center mkl:rounded-full mkl:border-2 mkl:border-[#f8f9ff] mkl:bg-violet-100 mkl:text-xs mkl:font-bold mkl:text-violet-700 mkl:transition-transform mkl:hover:-translate-y-1">
                            {avatarLabel2}
                        </div>
                        <div className="mkl:flex mkl:h-9 mkl:w-9 mkl:items-center mkl:justify-center mkl:rounded-full mkl:border-2 mkl:border-[#f8f9ff] mkl:bg-fuchsia-100 mkl:text-xs mkl:font-bold mkl:text-fuchsia-700 mkl:transition-transform mkl:hover:-translate-y-1">
                            {avatarLabel3}
                        </div>
                    </div>

                    <p className="mkl:text-xs mkl:leading-5 mkl:text-slate-500">
                        {locationCaption}<br />
                        <span className="mkl:font-semibold mkl:text-slate-700">
                            {locationText}
                        </span>
                    </p>
                </div>
            </div>
        </section>
    );
}
