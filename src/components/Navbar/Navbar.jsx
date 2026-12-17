import {useEffect, useRef, useState} from 'react';
import {NavLink} from 'react-router-dom';
import {GridIcon, HomeIcon, TypingIcon, WheelIcon} from './icons.jsx';
import './Navbar.css';

const NAV_ITEMS = [
    {to: '/', label: 'Home', Icon: HomeIcon, end: true},
    {to: '/wheel', label: 'Wheel', Icon: WheelIcon},
    {to: '/grid25', label: 'FindNum', Icon: GridIcon},
    {to: '/typing', label: 'Typing', Icon: TypingIcon}
];

export default function Navbar() {
    const [hidden, setHidden] = useState(false);
    const lastY = useRef(0);

    // Hide while scrolling down, show while scrolling up
    useEffect(() => {
        const onScroll = () => {
            const y = window.scrollY;
            setHidden(y > 50 && y > lastY.current);
            lastY.current = y;
        };
        window.addEventListener('scroll', onScroll, {passive: true});
        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    return (
        <nav className={`navbar${hidden ? ' navbar--hidden' : ''}`}>
            <div className="nav-dock">
                {NAV_ITEMS.map(({to, label, Icon, end}) => (
                    <NavLink key={to} to={to} end={end} className="nav-item">
                        <Icon/>
                        <span>{label}</span>
                    </NavLink>
                ))}
            </div>
        </nav>
    );
}
