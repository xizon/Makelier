import './style.css';

export interface TemplateProps {
    footerTagline?: string;
    /**
     * @control number
     */
    copyrightYear?: number;
    brandName?: string;
    brandUrl?: string;
    githubUrl?: string;
    linkedinUrl?: string;
    contactEmail?: string;
    footerGithubLabel?: string;
    footerLinkedinLabel?: string;
    footerEmailLabel?: string;
}

export function Template({
    footerTagline = 'A web creation toolkit for developers',
    copyrightYear = 2026,
    brandName = 'Makelier',
    brandUrl = 'https://makelier.com',
    githubUrl = '#',
    linkedinUrl = '#',
    contactEmail = 'mailto:hello@example.com',
    footerGithubLabel = 'GitHub ↗',
    footerLinkedinLabel = 'LinkedIn ↗',
    footerEmailLabel = 'Email ↗',
}: TemplateProps) {
    return (
        <footer className="mkl:relative mkl:z-10 mkl:border-t mkl:border-slate-200/80 mkl:bg-white/70 mkl:backdrop-blur-md">
            <div className="mkl:mx-auto mkl:flex mkl:max-w-[1200px] mkl:flex-col mkl:items-center mkl:justify-between mkl:gap-5 mkl:px-6 mkl:py-8 mkl:sm:flex-row">
                <a href="#home" className="mkl:text-lg mkl:font-extrabold mkl:tracking-tight">{footerTagline}<span className="mkl:text-violet-600">.</span></a>
                <p className="mkl:text-xs mkl:text-slate-400">&copy; {copyrightYear} <a href={brandUrl} target="_blank" rel="noreferrer">{brandName}</a>.</p>
                <div className="mkl:flex mkl:gap-5 mkl:text-xs mkl:font-semibold mkl:text-slate-500">
                    <a href={githubUrl} target="_blank" rel="noreferrer" className="mkl:transition-colors mkl:hover:text-violet-600">{footerGithubLabel}</a>
                    <a href={linkedinUrl} target="_blank" rel="noreferrer" className="mkl:transition-colors mkl:hover:text-violet-600">{footerLinkedinLabel}</a>
                    <a href={contactEmail} className="mkl:transition-colors mkl:hover:text-violet-600">{footerEmailLabel}</a>
                </div>
            </div>
        </footer>
    );
}
