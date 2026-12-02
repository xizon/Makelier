import './style.css';

import PrimaryMenu from '@/site/product-elegant/components/primary-menu';
import Logo from '@/site/product-elegant/components/logo';

export interface TemplateProps {

    navTheme?: 'light' | 'dark';
    logoLink?: string;
    navLinks?: Array<{ href: string; page: string; label: string }>;
}

export function Template({
    navTheme = 'light',
    logoLink = './home.html',
    navLinks = [
        { href: '#home', page: 'home', label: 'Home' },
        { href: '#about', page: 'about', label: 'About' },
        { href: '#projects', page: 'projects', label: 'Projects' },
        { href: '#experience', page: 'experience', label: 'Experience' },
        { href: '#skills', page: 'skills', label: 'Skills' },
        { href: '#contact', page: 'contact', label: 'Contact' },
    ],
}: TemplateProps) {
    return (
        <header className="mkl-header mkl:sticky mkl:top-0 mkl:z-[100] mkl:border-b mkl:border-white/70 mkl:bg-white/75 mkl:backdrop-blur-xl">
            <nav className="mkl:m-0 mkl:block mkl:w-full mkl:bg-gradient-to-r mkl:from-blue-600/80 mkl:to-violet-600/80 mkl:p-5 mkl:font-serif mkl:text-[1.2rem] mkl:text-gray-400 mkl:backdrop-blur-[12px]">
                <Logo theme={navTheme} link={logoLink} />
            </nav>

            <PrimaryMenu
                offsetTarget=".mkl-header"
                theme={navTheme}
                links={navLinks}
            />
        </header>
    );
}
