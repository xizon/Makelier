// Global styles
import '@/styles/tailwind.css';

// Custom styles
import './style.css';

// Components
import Main from '@/components/main';

export default function ContactPage() {
    return (
        <Main
            view="contact"
            logoLink="./home.html"
            nav={[
                { key: 'home', label: 'Home', href: './home.html' },
                { key: 'works', label: 'Works', href: './works.html' },
                { key: 'about', label: 'About', href: './about.html' },
                { key: 'contact', label: 'Contact', href: './contact.html' },
            ]}
            footer={{
                text: '&copy; 2026 Makelier.',
                href: 'https://github.com/xizon/Makelier',
            }}
            contact={{
                title: 'Let’s build something that moves.',
                seal: 'Open for new projects',
                links: [
                    { label: 'GitHub', note: 'Makelier', href: '#' },
                    { label: 'X', note: 'Community Updates', href: '#' },
                    { label: 'Email', note: 'Work with me', href: '#' },
                ],
            }}
        />
    );
}
